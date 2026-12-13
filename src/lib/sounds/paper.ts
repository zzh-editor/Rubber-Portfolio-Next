import { defineSound } from "./engine";

/** 纸张摊平展开音效：错落高频折痕弹开微脉冲 + 干爽纤维铺展摩擦噪声 */
export const paperUnfoldSound = defineSound({
  name: "PaperUnfold",
  duration: 0.28,
  vary: 0.05,
  room: 0.05,
  build: (v) => {
    v.noise({ filter: "bandpass", freq: 950, to: 3400, q: 0.85, at: 0, attack: 0.015, decay: 0.2, gain: 0.52 });
    v.noise({ filter: "highpass", freq: 3800, to: 6200, q: 0.7, at: 0.02, attack: 0.02, decay: 0.17, gain: 0.18 });
    v.click({ freq: 2400, q: 1.4, at: 0.0, decay: 0.009, gain: 0.36 });
    v.click({ freq: 3900, q: 1.6, at: 0.038, decay: 0.008, gain: 0.44 });
    v.click({ freq: 5200, q: 1.8, at: 0.082, decay: 0.007, gain: 0.42 });
    v.click({ freq: 3400, q: 1.5, at: 0.135, decay: 0.008, gain: 0.34 });
    v.click({ freq: 4700, q: 1.9, at: 0.19, decay: 0.006, gain: 0.24 });
    v.strike({ freq: 340, material: "wood", bend: 1.12, at: 0.03, decay: 0.022, gain: 0.16 });
  },
});

/** 纸团揉搓收起音效：密集折皱揉捏簇 + 向内收紧的纸纤维摩擦噪声 */
export const paperCrumpleSound = defineSound({
  name: "PaperCrumple",
  duration: 0.25,
  vary: 0.05,
  room: 0.04,
  build: (v) => {
    v.noise({ filter: "bandpass", freq: 3800, to: 1150, q: 1.0, at: 0, attack: 0.008, decay: 0.19, gain: 0.56 });
    v.noise({ filter: "bandpass", freq: 1800, to: 850, q: 1.2, at: 0.03, attack: 0.01, decay: 0.16, gain: 0.32 });
    v.click({ freq: 5400, q: 2.0, at: 0.0, decay: 0.007, gain: 0.48 });
    v.click({ freq: 3600, q: 1.8, at: 0.026, decay: 0.008, gain: 0.54 });
    v.click({ freq: 6200, q: 2.1, at: 0.054, decay: 0.007, gain: 0.5 });
    v.click({ freq: 2900, q: 1.6, at: 0.084, decay: 0.009, gain: 0.46 });
    v.click({ freq: 4800, q: 1.9, at: 0.118, decay: 0.008, gain: 0.4 });
    v.click({ freq: 3200, q: 1.7, at: 0.155, decay: 0.007, gain: 0.3 });
    v.click({ freq: 4200, q: 2.0, at: 0.19, decay: 0.006, gain: 0.2 });
    v.strike({ freq: 390, material: "wood", bend: 1.18, at: 0.04, decay: 0.02, gain: 0.18 });
    v.strike({ freq: 270, material: "wood", bend: 1.15, at: 0.12, decay: 0.02, gain: 0.16 });
  },
});
