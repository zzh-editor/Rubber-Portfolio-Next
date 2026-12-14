import { defineSound, type GraphContext } from "./engine";

export const THEME_TRANSITION_MS = 700;
const THEME_SOUND_DURATION = (THEME_TRANSITION_MS + 500) / 1000;

const SILENT = 0.0001;

function routePan(context: BaseAudioContext, node: AudioNode, output: AudioNode, pan?: number) {
  if (pan !== undefined && pan !== 0 && typeof context.createStereoPanner === "function") {
    const panner = context.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    node.connect(panner).connect(output);
    return;
  }
  node.connect(output);
}

/** 模拟温柔的木管/晨风暖调基底：低通滤波 + 轻微呼吸颤音，避免合成器正弦直出感 */
function addWarmAirReed(
  { context, output, when, pitch }: GraphContext,
  freq: number,
  at: number,
  attack: number,
  decay: number,
  gain: number
) {
  const t0 = when + at;
  const osc = context.createOscillator();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq * pitch, t0);

  const breath = context.createOscillator();
  const breathDepth = context.createGain();
  breath.frequency.value = 4.5;
  breathDepth.gain.value = 1.8 * pitch;
  breath.connect(breathDepth).connect(osc.frequency);

  const warmLp = context.createBiquadFilter();
  warmLp.type = "lowpass";
  warmLp.frequency.setValueAtTime(780 * pitch, t0);
  warmLp.Q.value = 0.6;

  const amp = context.createGain();
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(Math.max(gain, SILENT), t0 + attack);
  amp.gain.exponentialRampToValueAtTime(SILENT, t0 + attack + decay);

  osc.connect(warmLp).connect(amp).connect(output);
  osc.start(t0);
  breath.start(t0);
  const stopAt = t0 + attack + decay + 0.04;
  osc.stop(stopAt);
  breath.stop(stopAt);
}

/** 模拟远处清晨林间鸟鸣：平滑音高滑音 + 轻微鸣管调制 + 距离空气衰减 */
function addDistantBirdSyllable(
  { context, output, when, pitch }: GraphContext,
  opts: {
    at: number;
    duration: number;
    fStart: number;
    fPeak: number;
    fEnd: number;
    gain: number;
    pan: number;
  }
) {
  const t0 = when + opts.at;
  const tPeak = t0 + opts.duration * 0.45;
  const tEnd = t0 + opts.duration;

  const carrier = context.createOscillator();
  carrier.type = "sine";
  carrier.frequency.setValueAtTime(opts.fStart * pitch, t0);
  carrier.frequency.exponentialRampToValueAtTime(opts.fPeak * pitch, tPeak);
  carrier.frequency.exponentialRampToValueAtTime(opts.fEnd * pitch, tEnd);

  const syrinx = context.createOscillator();
  const syrinxDepth = context.createGain();
  syrinx.frequency.value = 26;
  syrinxDepth.gain.value = 16 * pitch;
  syrinx.connect(syrinxDepth).connect(carrier.frequency);

  const distanceLp = context.createBiquadFilter();
  distanceLp.type = "lowpass";
  distanceLp.frequency.value = 3400;
  distanceLp.Q.value = 0.5;

  const amp = context.createGain();
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(opts.gain, t0 + 0.022);
  amp.gain.exponentialRampToValueAtTime(SILENT, tEnd);

  carrier.connect(distanceLp).connect(amp);
  routePan(context, amp, output, opts.pan);

  carrier.start(t0);
  syrinx.start(t0);
  carrier.stop(tEnd + 0.02);
  syrinx.stop(tEnd + 0.02);
}

/** 模拟真实野外蟋蟀鸣叫：连续载波 + 28Hz 连续平滑 AM 翼膜振颤调制 + 远距带通/低通空气衰减 */
function addDistantCricketSyllable(
  { context, output, when, pitch }: GraphContext,
  opts: {
    at: number;
    duration: number;
    freq: number;
    gain: number;
    pan: number;
  }
) {
  const t0 = when + opts.at;
  const tEnd = t0 + opts.duration;
  const f1 = opts.freq * pitch;

  const carrier1 = context.createOscillator();
  carrier1.type = "sine";
  carrier1.frequency.setValueAtTime(f1, t0);

  const carrier2 = context.createOscillator();
  carrier2.type = "sine";
  carrier2.frequency.setValueAtTime(Math.min(f1 * 2, 11000), t0);
  const subGain = context.createGain();
  subGain.gain.value = 0.12;

  // 28Hz 连续振翅包络调制（[0, 1] 间平滑往复，避免机械方波脉冲感）
  const amGain = context.createGain();
  amGain.gain.setValueAtTime(0.5, t0);
  const lfo = context.createOscillator();
  lfo.frequency.value = 28;
  const lfoDepth = context.createGain();
  lfoDepth.gain.value = 0.5;
  lfo.connect(lfoDepth).connect(amGain.gain);

  const bp = context.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(f1, t0);
  bp.Q.value = 3.2;

  const airLp = context.createBiquadFilter();
  airLp.type = "lowpass";
  airLp.frequency.setValueAtTime(4800, t0);

  const syllableAmp = context.createGain();
  syllableAmp.gain.setValueAtTime(0, t0);
  syllableAmp.gain.linearRampToValueAtTime(opts.gain, t0 + opts.duration * 0.28);
  syllableAmp.gain.exponentialRampToValueAtTime(SILENT, tEnd);

  carrier1.connect(amGain);
  carrier2.connect(subGain).connect(amGain);
  amGain.connect(bp).connect(airLp).connect(syllableAmp);
  routePan(context, syllableAmp, output, opts.pan);

  carrier1.start(t0);
  carrier2.start(t0);
  lfo.start(t0);
  const stopAt = tEnd + 0.02;
  carrier1.stop(stopAt);
  carrier2.stop(stopAt);
  lfo.stop(stopAt);
}

/**
 * 夜到日（1.20s，较 0.70s 视觉揭示延后 0.50s 渐弱收尾）：温润晨风拂叶 + 空气五度暖底 + 远处两声林间鸟鸣
 */
export const nightToDaySound = defineSound({
  name: "NightToDay",
  duration: THEME_SOUND_DURATION,
  vary: 0.03,
  space: "air",
  room: 0.5,
  build: (v) => {
    // 晨风拂过空气与树梢，0.70s 视觉切换完成后自然渐弱消散
    v.noise({
      color: "pink",
      filter: "bandpass",
      freq: 360,
      to: 780,
      q: 0.65,
      lowpass: 2400,
      pan: -0.18,
      at: 0,
      attack: 0.2,
      decay: 0.96,
      gain: 0.34,
    });
    v.noise({
      color: "pink",
      filter: "bandpass",
      freq: 980,
      to: 1650,
      q: 0.75,
      lowpass: 3100,
      pan: 0.2,
      at: 0.05,
      attack: 0.22,
      decay: 0.92,
      gain: 0.24,
    });

    v.graph((ctx) => {
      // 柔和空气五度暖意，随尾音平滑淡出
      addWarmAirReed(ctx, 293.66, 0.02, 0.24, 0.92, 0.075);
      addWarmAirReed(ctx, 439.5, 0.06, 0.24, 0.88, 0.055);

      // 远处清晨鸟鸣两音节，混响融入尾段渐弱风声
      addDistantBirdSyllable(ctx, {
        at: 0.16,
        duration: 0.085,
        fStart: 2350,
        fPeak: 2760,
        fEnd: 2640,
        gain: 0.036,
        pan: -0.25,
      });
      addDistantBirdSyllable(ctx, {
        at: 0.33,
        duration: 0.115,
        fStart: 2520,
        fPeak: 3040,
        fEnd: 2890,
        gain: 0.042,
        pan: -0.22,
      });
    });
  },
});

/**
 * 日到夜（1.20s，较 0.70s 视觉揭示延后 0.50s 渐弱收尾）：暮风缓缓低沉退场 + 草丛远距秋虫轻鸣 + 尾段静谧消融
 */
export const dayToNightSound = defineSound({
  name: "DayToNight",
  duration: THEME_SOUND_DURATION,
  vary: 0.03,
  space: "air",
  room: 0.46,
  build: (v) => {
    // 傍晚晚风缓降，延展 0.50s 平滑音量淡出至夜幕静谧
    v.noise({
      color: "pink",
      filter: "lowpass",
      freq: 960,
      to: 180,
      q: 0.5,
      pan: -0.15,
      at: 0,
      attack: 0.15,
      decay: 1.02,
      gain: 0.32,
    });
    v.noise({
      color: "pink",
      filter: "bandpass",
      freq: 520,
      to: 180,
      q: 0.7,
      lowpass: 900,
      pan: 0.15,
      at: 0.03,
      attack: 0.18,
      decay: 0.96,
      gain: 0.24,
    });

    // 远距自然蟋蟀轻鸣两拍，后段随晚风彻底渐弱归于宁静
    v.graph((ctx) => {
      addDistantCricketSyllable(ctx, {
        at: 0.18,
        duration: 0.115,
        freq: 3780,
        gain: 0.03,
        pan: 0.26,
      });
      addDistantCricketSyllable(ctx, {
        at: 0.41,
        duration: 0.105,
        freq: 3760,
        gain: 0.019,
        pan: 0.28,
      });
    });
  },
});
