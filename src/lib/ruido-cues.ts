import { defineCue, type Cue } from "@anaarsonist/ruido";
import { air, fm, struck, tone } from "@anaarsonist/ruido/layers";
import { hall, room } from "@anaarsonist/ruido/effects";

/** 自定义日夜切换合成音效（保持原有自然听感，其余交互走 paper 主题） */
export const SOUND_CUES = {
  nightToDay: defineCue({
    gain: 0.88,
    room: 0,
    vary: { pitch: 0.02, level: 0.04 },
    effects: [hall({ decay: 1.05, damping: 0.45, mix: 0.24, width: 0.8 })],
    layers: [
      air(320, 1450, {
        color: "pink",
        attack: 0.14,
        decay: 0.72,
        peak: 0.11,
        pan: -0.1,
      }),
      struck({
        frequency: 523.25,
        material: "glass",
        hardness: 0.3,
        damping: 0.4,
        attack: 0.015,
        decay: 0.85,
        peak: 0.085,
        offset: 0.06,
        pan: -0.18,
      }),
      struck({
        frequency: 659.25,
        material: "glass",
        hardness: 0.28,
        damping: 0.42,
        attack: 0.015,
        decay: 0.9,
        peak: 0.08,
        offset: 0.16,
        pan: 0.12,
      }),
      struck({
        frequency: 783.99,
        material: "glass",
        hardness: 0.26,
        damping: 0.45,
        attack: 0.018,
        decay: 0.95,
        peak: 0.075,
        offset: 0.27,
        pan: 0.22,
      }),
      tone({
        frequency: 392,
        glideTo: 523.25,
        glideTime: 0.65,
        waveform: "sine",
        attack: 0.12,
        decay: 0.95,
        peak: 0.045,
        filter: { type: "lowpass", frequency: 1400 },
      }),
    ],
  }),

  dayToNight: defineCue({
    gain: 0.88,
    room: 0,
    vary: { pitch: 0.02, level: 0.04 },
    effects: [room({ decay: 0.9, damping: 0.68, mix: 0.22, width: 0.75 })],
    layers: [
      air(920, 260, {
        color: "brown",
        attack: 0.12,
        decay: 0.82,
        peak: 0.14,
        pan: 0.1,
      }),
      struck({
        frequency: 392,
        material: "wood",
        hardness: 0.22,
        damping: 0.6,
        attack: 0.012,
        decay: 0.75,
        peak: 0.095,
        offset: 0.05,
        pan: -0.15,
      }),
      struck({
        frequency: 293.66,
        material: "wood",
        hardness: 0.2,
        damping: 0.65,
        attack: 0.014,
        decay: 0.85,
        peak: 0.09,
        offset: 0.18,
        pan: 0.15,
      }),
      fm({
        frequency: 2150,
        ratio: 1.5,
        index: 0.4,
        indexTo: 0.1,
        indexTime: 0.25,
        attack: 0.06,
        decay: 0.52,
        peak: 0.018,
        offset: 0.34,
        pan: 0.28,
        vibrato: { rate: 14, depth: 8, delay: 0.04 },
        tremolo: { rate: 16, depth: 0.35 },
      }),
    ],
  }),
} as const satisfies Record<string, Cue>;

export type CustomSoundCueName = keyof typeof SOUND_CUES;
