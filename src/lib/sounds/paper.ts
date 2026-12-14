import { defineSound } from "./engine";

/** 纸张从容摊平音效（0.84s，匹配 3D 展平节奏）：松弛折皱 -> 大幅面纤维滑开 -> 手掌抚平落定 */
export const paperUnfoldSound = defineSound({
  name: "PaperUnfold",
  duration: 0.84,
  vary: 0.04,
  space: "air",
  room: 0.22,
  build: (v) => {
    // 阶段 1 (0.00-0.28s): 纸团松开，温润厚实的棉纸腔体微动
    v.noise({
      color: "pink",
      filter: "bandpass",
      freq: 340,
      to: 780,
      q: 0.75,
      lowpass: 2600,
      at: 0,
      attack: 0.045,
      decay: 0.22,
      gain: 0.42,
    });
    v.noise({
      color: "pink",
      filter: "bandpass",
      freq: 190,
      to: 280,
      q: 1.1,
      at: 0.01,
      attack: 0.03,
      decay: 0.18,
      gain: 0.26,
    });
    v.noise({
      color: "pink",
      filter: "bandpass",
      freq: 1150,
      to: 1450,
      q: 1.1,
      lowpass: 2900,
      at: 0.06,
      attack: 0.012,
      decay: 0.028,
      gain: 0.2,
    });
    v.noise({
      color: "pink",
      filter: "bandpass",
      freq: 1620,
      to: 1900,
      q: 1.15,
      lowpass: 3000,
      at: 0.145,
      attack: 0.01,
      decay: 0.03,
      gain: 0.22,
    });

    // 阶段 2 (0.20-0.58s): 纸面舒展铺开，宽频纤维摩擦与柔和折痕舒滑
    v.noise({
      color: "pink",
      filter: "bandpass",
      freq: 520,
      to: 1480,
      q: 0.65,
      lowpass: 3200,
      pan: -0.12,
      at: 0.2,
      attack: 0.08,
      decay: 0.28,
      gain: 0.48,
    });
    v.noise({
      color: "pink",
      filter: "bandpass",
      freq: 240,
      to: 340,
      q: 0.9,
      at: 0.22,
      attack: 0.06,
      decay: 0.24,
      gain: 0.24,
    });
    v.noise({
      color: "pink",
      filter: "bandpass",
      freq: 1380,
      to: 1720,
      q: 1.05,
      lowpass: 3100,
      pan: -0.06,
      at: 0.27,
      attack: 0.008,
      decay: 0.038,
      gain: 0.24,
    });
    v.noise({
      color: "pink",
      filter: "bandpass",
      freq: 1820,
      to: 1520,
      q: 1.0,
      lowpass: 3100,
      pan: 0.08,
      at: 0.41,
      attack: 0.009,
      decay: 0.038,
      gain: 0.22,
    });

    // 阶段 3 (0.48-0.82s): 纸页落定，轻柔抚平余韵
    v.noise({
      color: "pink",
      filter: "bandpass",
      freq: 1250,
      to: 720,
      q: 0.7,
      lowpass: 2400,
      pan: 0.14,
      at: 0.48,
      attack: 0.07,
      decay: 0.26,
      gain: 0.3,
    });
  },
});

/** 纸张揉搓收拢音效（0.72s，匹配 3D 合拢节奏）：向内收拢 -> 温润层叠揉捏 -> 轻压归位 */
export const paperCrumpleSound = defineSound({
  name: "PaperCrumple",
  duration: 0.72,
  vary: 0.04,
  space: "air",
  room: 0.2,
  build: (v) => {
    // 阶段 1 (0.00-0.26s): 平面纸张从四边收拢起皱
    v.noise({
      color: "pink",
      filter: "bandpass",
      freq: 1450,
      to: 780,
      q: 0.7,
      lowpass: 3000,
      at: 0,
      attack: 0.04,
      decay: 0.2,
      gain: 0.44,
    });
    v.noise({
      color: "pink",
      filter: "bandpass",
      freq: 290,
      to: 210,
      q: 1.0,
      at: 0.02,
      attack: 0.025,
      decay: 0.16,
      gain: 0.25,
    });

    // 阶段 2 (0.16-0.50s): 温润错落的折皱揉压，无干涩尖刺
    v.noise({
      color: "pink",
      filter: "bandpass",
      freq: 1650,
      to: 920,
      q: 0.85,
      lowpass: 3200,
      pan: 0.1,
      at: 0.18,
      attack: 0.05,
      decay: 0.22,
      gain: 0.46,
    });
    v.noise({
      color: "pink",
      filter: "bandpass",
      freq: 1960,
      to: 1420,
      q: 1.15,
      lowpass: 3100,
      at: 0.16,
      attack: 0.008,
      decay: 0.032,
      gain: 0.24,
    });
    v.noise({
      color: "pink",
      filter: "bandpass",
      freq: 1560,
      to: 1180,
      q: 1.1,
      lowpass: 3000,
      pan: -0.08,
      at: 0.29,
      attack: 0.009,
      decay: 0.035,
      gain: 0.26,
    });
    v.noise({
      color: "pink",
      filter: "bandpass",
      freq: 2050,
      to: 1380,
      q: 1.15,
      lowpass: 3100,
      pan: 0.08,
      at: 0.41,
      attack: 0.008,
      decay: 0.028,
      gain: 0.22,
    });

    // 阶段 3 (0.42-0.70s): 轻握定型成团，柔和退入空间空气感
    v.noise({
      color: "pink",
      filter: "bandpass",
      freq: 860,
      to: 460,
      q: 0.9,
      lowpass: 2000,
      at: 0.42,
      attack: 0.04,
      decay: 0.22,
      gain: 0.28,
    });
  },
});
