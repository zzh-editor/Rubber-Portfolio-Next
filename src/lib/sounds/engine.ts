import { audioOutput, getAudioContext } from "@/lib/audio-context";

export interface PlayOptions {
  volume?: number;
  pitch?: number;
}

export interface SoundTarget {
  context: BaseAudioContext;
  destination: AudioNode;
  when: number;
  volume: number;
  pitch: number;
}

export interface ToneSpec {
  type?: OscillatorType;
  freq: number;
  to?: number;
  glide?: number;
  bend?: number;
  at?: number;
  attack?: number;
  decay: number;
  gain: number;
}

export interface NoiseSpec {
  filter?: BiquadFilterType;
  color?: "white" | "pink";
  freq: number;
  to?: number;
  q?: number;
  lowpass?: number;
  pan?: number;
  at?: number;
  attack?: number;
  decay: number;
  gain: number;
}

export interface ClickSpec {
  freq: number;
  q?: number;
  at?: number;
  decay?: number;
  gain: number;
}

export interface Material {
  partials: readonly (readonly [ratio: number, level: number])[];
  damping: number;
}

export const MATERIALS = {
  wood: { partials: [[1, 1], [2.76, 0.3], [5.4, 0.08]], damping: 1.3 },
  plastic: { partials: [[1, 1], [2.43, 0.4], [4.86, 0.14]], damping: 0.9 },
  glass: { partials: [[1, 1], [2.32, 0.42], [4.25, 0.2], [6.63, 0.08]], damping: 0.55 },
  metal: { partials: [[1, 1], [2.76, 0.5], [5.4, 0.26], [8.93, 0.1]], damping: 0.4 },
  mallet: { partials: [[1, 1], [3.99, 0.2], [9.14, 0.05]], damping: 0.8 },
  bell: { partials: [[1, 1], [2.0, 0.34], [2.76, 0.2], [5.4, 0.07]], damping: 0.5 },
} satisfies Record<string, Material>;

export interface StrikeSpec {
  freq: number;
  material?: keyof typeof MATERIALS | Material;
  bend?: number;
  at?: number;
  decay: number;
  gain: number;
}

export interface GraphContext {
  context: BaseAudioContext;
  output: AudioNode;
  when: number;
  pitch: number;
}

export interface Voice {
  tone(spec: ToneSpec): void;
  noise(spec: NoiseSpec): void;
  click(spec: ClickSpec): void;
  strike(spec: StrikeSpec): void;
  graph(fn: (ctx: GraphContext) => void): void;
}

export interface Sound {
  name: string;
  duration: number;
  play(options?: PlayOptions): void;
  render(target: SoundTarget): void;
}

export interface SoundRecipe {
  name: string;
  duration: number;
  vary?: number;
  room?: number;
  space?: "room" | "air";
  build: (voice: Voice) => void;
}

const MASTER_GAIN = 0.16;
const SILENT = 0.0001;
const SETTLE = 0.015;

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();
const pinkNoiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

export function noiseBuffer(context: BaseAudioContext) {
  let buffer = noiseBuffers.get(context);
  if (!buffer) {
    buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffers.set(context, buffer);
  }
  return buffer;
}

/** 2 秒长粉红噪声缓冲：中低频更饱满自然，适合纸张、风声与自然环境底噪 */
export function pinkNoiseBuffer(context: BaseAudioContext) {
  let buffer = pinkNoiseBuffers.get(context);
  if (!buffer) {
    const length = context.sampleRate * 2;
    buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
      data[i] = Math.max(-1, Math.min(1, sample));
    }
    pinkNoiseBuffers.set(context, buffer);
  }
  return buffer;
}

const ROOM_LENGTH = 0.3;
const ROOM_GAIN = 6;
const AIR_LENGTH = 1.5;
const AIR_GAIN = 3.2;
const roomBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();
const airBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

function roomBuffer(context: BaseAudioContext) {
  let buffer = roomBuffers.get(context);
  if (!buffer) {
    const rate = context.sampleRate;
    const length = Math.ceil(ROOM_LENGTH * rate);
    buffer = context.createBuffer(2, length, rate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      let smooth = 0;
      for (let i = Math.floor(0.004 * rate); i < length; i++) {
        const t = i / rate;
        const brightness = 0.7 * Math.exp(-t / 0.08) + 0.08;
        smooth += brightness * (Math.random() * 2 - 1 - smooth);
        data[i] = smooth * Math.exp(-t / 0.043);
      }
      for (let r = 0; r < 8; r++) {
        const at = Math.floor((0.005 + Math.random() * 0.022) * rate);
        data[at] += (Math.random() < 0.5 ? -1 : 1) * (0.5 - r * 0.05);
      }
    }
    roomBuffers.set(context, buffer);
  }
  return buffer;
}

function airBuffer(context: BaseAudioContext) {
  let buffer = airBuffers.get(context);
  if (!buffer) {
    const rate = context.sampleRate;
    const length = Math.ceil(AIR_LENGTH * rate);
    buffer = context.createBuffer(2, length, rate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      let smooth = 0;
      for (let i = Math.floor(0.006 * rate); i < length; i++) {
        const t = i / rate;
        const brightness = 0.42 * Math.exp(-t / 0.24) + 0.05;
        smooth += brightness * (Math.random() * 2 - 1 - smooth);
        data[i] = smooth * Math.exp(-t / 0.28) * (1 - Math.exp(-t / 0.014));
      }
    }
    airBuffers.set(context, buffer);
  }
  return buffer;
}

const rooms = new WeakMap<AudioNode, ConvolverNode>();
const airs = new WeakMap<AudioNode, ConvolverNode>();

function roomFor(context: BaseAudioContext, destination: AudioNode) {
  let room = rooms.get(destination);
  if (!room) {
    room = context.createConvolver();
    room.buffer = roomBuffer(context);
    room.connect(destination);
    rooms.set(destination, room);
  }
  return room;
}

function airFor(context: BaseAudioContext, destination: AudioNode) {
  let air = airs.get(destination);
  if (!air) {
    air = context.createConvolver();
    air.buffer = airBuffer(context);
    air.connect(destination);
    airs.set(destination, air);
  }
  return air;
}

function connectWithPan(context: BaseAudioContext, node: AudioNode, output: AudioNode, pan?: number) {
  if (pan !== undefined && pan !== 0 && typeof context.createStereoPanner === "function") {
    const panner = context.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    node.connect(panner).connect(output);
    return;
  }
  node.connect(output);
}

function envelope(param: AudioParam, start: number, attack: number, decay: number, peak: number) {
  param.setValueAtTime(0, start);
  param.linearRampToValueAtTime(Math.max(peak, SILENT), start + attack);
  param.exponentialRampToValueAtTime(SILENT, start + attack + decay);
}

function voiceFor(target: SoundTarget, output: AudioNode): Voice {
  const { context, when, pitch } = target;
  const ceiling = Math.min(12000, context.sampleRate * 0.45);

  const tone: Voice["tone"] = ({ type = "sine", freq, to, glide, bend, at = 0, attack = 0.002, decay, gain }) => {
    const start = when + at;
    const osc = context.createOscillator();
    const amp = context.createGain();
    osc.type = type;
    const base = freq * pitch;
    osc.frequency.setValueAtTime(base * (bend ?? 1), start);
    if (bend !== undefined) osc.frequency.exponentialRampToValueAtTime(base, start + SETTLE);
    if (to !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(to * pitch, start + Math.max(glide ?? attack + decay, SETTLE));
    }
    envelope(amp.gain, start, attack, decay, gain);
    osc.connect(amp).connect(output);
    osc.start(start);
    osc.stop(start + attack + decay + 0.02);
  };

  const noise: Voice["noise"] = ({
    filter = "bandpass",
    color = "white",
    freq,
    to,
    q = 1,
    lowpass,
    pan,
    at = 0,
    attack = 0.002,
    decay,
    gain,
  }) => {
    const start = when + at;
    const source = context.createBufferSource();
    const shape = context.createBiquadFilter();
    const amp = context.createGain();
    source.buffer = color === "pink" ? pinkNoiseBuffer(context) : noiseBuffer(context);
    shape.type = filter;
    shape.Q.value = q;
    shape.frequency.setValueAtTime(Math.min(freq * pitch, ceiling), start);
    if (to !== undefined) {
      shape.frequency.exponentialRampToValueAtTime(Math.min(to * pitch, ceiling), start + attack + decay);
    }
    envelope(amp.gain, start, attack, decay, gain);

    let tail: AudioNode = shape;
    if (lowpass !== undefined) {
      const lp = context.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(Math.min(lowpass * pitch, ceiling), start);
      shape.connect(lp);
      tail = lp;
    }

    source.connect(shape);
    tail.connect(amp);
    connectWithPan(context, amp, output, pan);
    const maxOffset = Math.max(0.1, source.buffer.duration - (attack + decay + 0.05));
    source.start(start, Math.random() * maxOffset);
    source.stop(start + attack + decay + 0.03);
  };

  return {
    tone,
    noise,
    click({ freq, q = 2, at = 0, decay = 0.005, gain }) {
      noise({ freq: freq * (0.94 + Math.random() * 0.12), q, at, attack: 0.0005, decay, gain });
    },
    strike({ freq, material = "plastic", bend = 1.01, at = 0, decay, gain }) {
      const { partials, damping } = typeof material === "string" ? MATERIALS[material] : material;
      for (const [ratio, level] of partials) {
        if (freq * ratio * pitch * bend > ceiling) continue;
        tone({
          freq: freq * ratio * (1 + (Math.random() * 2 - 1) * 0.003),
          bend,
          at,
          attack: 0.001,
          decay: decay / ratio ** damping,
          gain: gain * level,
        });
      }
    },
    graph(fn) {
      fn({ context, output, when, pitch });
    },
  };
}

export function defineSound({ name, duration, vary = 0, room = 0.12, space = "room", build }: SoundRecipe): Sound {
  const render = (target: SoundTarget) => {
    const { context, destination } = target;
    const output = context.createGain();
    output.gain.value = MASTER_GAIN * target.volume;
    output.connect(destination);
    if (room > 0) {
      const send = context.createGain();
      send.gain.value = room * (space === "air" ? AIR_GAIN : ROOM_GAIN);
      output
        .connect(send)
        .connect(space === "air" ? airFor(context, destination) : roomFor(context, destination));
    }
    build(voiceFor(target, output));
  };

  const scheduleOnLive = (context: AudioContext, volume: number, pitch: number) => {
    const spread = vary ? 1 + (Math.random() * 2 - 1) * vary : 1;
    render({
      context,
      destination: audioOutput(context),
      when: context.currentTime + 0.005,
      volume,
      pitch: pitch * spread,
    });
  };

  return {
    name,
    duration,
    render,
    play({ volume = 1, pitch = 1 } = {}) {
      const context = getAudioContext();
      if (!context || volume <= 0) return;
      if (context.state === "running") {
        scheduleOnLive(context, volume, pitch);
        return;
      }
      // 防止 AudioContext 被浏览器挂起时堆积未播放节点，仅在手势即时恢复时发声
      const t0 = performance.now();
      void context
        .resume()
        .then(() => {
          if (context.state === "running" && performance.now() - t0 < 100) {
            scheduleOnLive(context, volume, pitch);
          }
        })
        .catch(() => undefined);
    },
  };
}
