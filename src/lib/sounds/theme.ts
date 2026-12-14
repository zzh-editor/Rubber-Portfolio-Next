import { defineSound } from "./engine";

export const THEME_TRANSITION_MS = 700;

/**
 * 夜到日（0.70s）：温暖大九和弦正弦铺底 + 三颗轻盈晨光泛音 + 柔和晨风空气层，模拟阳光铺洒的空灵感
 */
export const nightToDaySound = defineSound({
  name: "NightToDay",
  duration: THEME_TRANSITION_MS / 1000,
  room: 0.42,
  build: (v) => {
    v.tone({ type: "sine", freq: 523.25, at: 0, attack: 0.08, decay: 0.52, gain: 0.14 });
    v.tone({ type: "sine", freq: 783.99, at: 0.03, attack: 0.1, decay: 0.5, gain: 0.12 });
    v.tone({ type: "sine", freq: 987.77, at: 0.06, attack: 0.12, decay: 0.48, gain: 0.09 });
    v.tone({ type: "sine", freq: 1174.66, at: 0.1, attack: 0.14, decay: 0.46, gain: 0.07 });

    v.strike({ freq: 1046.5, material: "glass", at: 0.04, decay: 0.36, gain: 0.09 });
    v.strike({ freq: 1318.5, material: "bell", at: 0.16, decay: 0.34, gain: 0.08 });
    v.strike({ freq: 1567.98, material: "glass", at: 0.28, decay: 0.32, gain: 0.07 });

    v.noise({ filter: "bandpass", freq: 1800, to: 4600, q: 0.65, at: 0.06, attack: 0.14, decay: 0.46, gain: 0.12 });
  },
});

/**
 * 日到夜（0.70s）：沉静低音五度铺底 + 两拍克制秋虫轻鸣 + 远处柔和夜枭低鸣，随后归于静谧
 */
export const dayToNightSound = defineSound({
  name: "DayToNight",
  duration: THEME_TRANSITION_MS / 1000,
  room: 0.32,
  build: (v) => {
    v.tone({ type: "sine", freq: 220, to: 196, glide: 0.5, at: 0, attack: 0.09, decay: 0.55, gain: 0.16 });
    v.tone({ type: "sine", freq: 293.66, at: 0.04, attack: 0.12, decay: 0.5, gain: 0.09 });
    v.tone({ type: "sine", freq: 440, at: 0.08, attack: 0.14, decay: 0.44, gain: 0.04 });

    v.noise({ filter: "bandpass", freq: 900, to: 380, q: 0.9, at: 0.02, attack: 0.1, decay: 0.5, gain: 0.1 });

    // 两小拍克制夜虫轻鸣
    for (const at of [0.15, 0.175, 0.2, 0.29, 0.315, 0.34]) {
      v.tone({ type: "sine", freq: 4180, to: 4260, at, attack: 0.003, decay: 0.016, gain: 0.055 });
    }

    // 远处柔和夜枭低鸣，随后夜幕彻底沉静
    v.tone({ type: "sine", freq: 392, to: 349, glide: 0.22, at: 0.38, attack: 0.045, decay: 0.24, gain: 0.09 });
  },
});
