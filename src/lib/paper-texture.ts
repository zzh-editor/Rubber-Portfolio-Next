export const PAPER_TEX_W = 520;
export const PAPER_TEX_H = 475;
const SHEET_ASPECT = 348 / 318;
const DEFAULT_SEED = 1013 + 2 * 7919;

export interface CrumpleFold {
  nx: number;
  ny: number;
  c: number;
  amp: number;
}

export interface CrumpleRidge {
  px: number;
  py: number;
  nx: number;
  ny: number;
  w: number;
  len: number;
  amp: number;
}

export interface PaperBaseCanvases {
  lightCanvas: HTMLCanvasElement;
  darkCanvas: HTMLCanvasElement;
}

export interface SharedPaperTextures extends PaperBaseCanvases {
  lightUrl: string;
  darkUrl: string;
}

function mulberry(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 与 3D 纸张网格共享同源皱褶高度场参数（保证 3D 展平终点与展开 CSS 卡片褶皱走势一致）。
 */
export function createCrumpleFieldParams(seed: number, aspect = SHEET_ASPECT): {
  folds: CrumpleFold[];
  ridges: CrumpleRidge[];
  nextRand: () => number;
} {
  const r = mulberry(seed);
  const folds: CrumpleFold[] = Array.from({ length: 22 }, () => {
    const a = r() * Math.PI * 2;
    return {
      nx: Math.cos(a),
      ny: Math.sin(a),
      c: (r() - 0.5) * 0.9,
      amp: (r() * 2 - 1) * (0.4 + r() * 0.6),
    };
  });
  const ridges: CrumpleRidge[] = Array.from({ length: 170 }, () => {
    const a = r() * Math.PI * 2;
    return {
      px: (r() - 0.5) * aspect * 1.1,
      py: (r() - 0.5) * 1.1,
      nx: Math.cos(a),
      ny: Math.sin(a),
      w: 0.024 + r() * 0.04,
      len: 0.06 + r() * 0.28,
      amp: r() * 2 - 1,
    };
  });
  return { folds, ridges, nextRand: r };
}

let directionalGrainTile: HTMLCanvasElement | null = null;
/**
 * 256×256 无缝周期微浮雕方向颗粒图（左上受光、右下背光的立体砂砾颗粒感，无线条）。
 */
function getDirectionalGrainTile(): HTMLCanvasElement {
  if (directionalGrainTile) return directionalGrainTile;
  const size = 256;
  const raw = new Float32Array(size * size);
  const r = mulberry(11);
  for (let i = 0; i < raw.length; i++) {
    raw[i] = r();
  }

  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const ym = (y - 1) & 255;
    const yp = (y + 1) & 255;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1) & 255;
      const xp = (x + 1) & 255;
      const coarse =
        (raw[ym * size + xm] +
          raw[ym * size + x] +
          raw[ym * size + xp] +
          raw[y * size + xm] +
          raw[y * size + x] +
          raw[y * size + xp] +
          raw[yp * size + xm] +
          raw[yp * size + x] +
          raw[yp * size + xp]) /
        9;
      height[y * size + x] = raw[y * size + x] * 0.65 + coarse * 0.35;
    }
  }

  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    const ym = (y - 1) & 255;
    const yp = (y + 1) & 255;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1) & 255;
      const xp = (x + 1) & 255;
      const dhx = height[y * size + xp] - height[y * size + xm];
      const dhy = height[yp * size + x] - height[ym * size + x];
      const bump = dhx * -0.6 + dhy * -0.8;
      const lum = Math.max(0, Math.min(255, Math.round(128 + bump * 115)));
      const idx = (y * size + x) * 4;
      img.data[idx] = lum;
      img.data[idx + 1] = lum;
      img.data[idx + 2] = lum;
      img.data[idx + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  directionalGrainTile = c;
  return c;
}

/** 叠加双尺度有机纸浆云斑，提供温润天然厚度变化 */
function paintPulpClouds(
  ctx: CanvasRenderingContext2D,
  r: () => number,
  wCells: number,
  hCells: number,
  alpha: number,
  paletteFn: (rand: number) => string
) {
  const blot = document.createElement("canvas");
  blot.width = wCells;
  blot.height = hCells;
  const b = blot.getContext("2d")!;
  for (let y = 0; y < hCells; y++) {
    for (let x = 0; x < wCells; x++) {
      b.fillStyle = paletteFn(r());
      b.fillRect(x, y, 1, 1);
    }
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = "soft-light";
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(blot, 0, 0, PAPER_TEX_W, PAPER_TEX_H);
  ctx.restore();
}

/** 叠加双尺度微浮雕方向砂感颗粒（纯点状微凹凸，无任何线条） */
function paintGrainLayers(
  ctx: CanvasRenderingContext2D,
  fineAlpha: number,
  coarseAlpha: number
) {
  const tile = getDirectionalGrainTile();
  const pattern = ctx.createPattern(tile, "repeat")!;

  ctx.save();
  ctx.globalAlpha = fineAlpha;
  ctx.globalCompositeOperation = "overlay";
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, PAPER_TEX_W, PAPER_TEX_H);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = coarseAlpha;
  ctx.globalCompositeOperation = "soft-light";
  ctx.scale(1.3, 1.3);
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, PAPER_TEX_W / 1.3, PAPER_TEX_H / 1.3);
  ctx.restore();
}

function paintEdgeVignette(
  ctx: CanvasRenderingContext2D,
  size: number,
  rgbaStart: string,
  rgbaEnd: string
) {
  const edge = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    rx: number,
    ry: number,
    rw: number,
    rh: number
  ) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, rgbaStart);
    g.addColorStop(1, rgbaEnd);
    ctx.fillStyle = g;
    ctx.fillRect(rx, ry, rw, rh);
  };
  edge(0, 0, size, 0, 0, 0, size, PAPER_TEX_H);
  edge(PAPER_TEX_W, 0, PAPER_TEX_W - size, 0, PAPER_TEX_W - size, 0, size, PAPER_TEX_H);
  edge(0, 0, 0, size, 0, 0, PAPER_TEX_W, size);
  edge(0, PAPER_TEX_H, 0, PAPER_TEX_H - size, 0, PAPER_TEX_H - size, PAPER_TEX_W, size);
}

/** 绘制亮色手工棉纸纯颗粒底纹（供 3D 纸团采样） */
function paintStationeryPaper(ctx: CanvasRenderingContext2D, seed: number) {
  const r = mulberry(seed);
  ctx.fillStyle = "#f5f1e6";
  ctx.fillRect(0, 0, PAPER_TEX_W, PAPER_TEX_H);

  paintPulpClouds(ctx, r, 24, 22, 0.08, (v) => {
    const lum = Math.round(132 + v * 58);
    return `rgb(${lum},${lum - 4},${lum - 12})`;
  });
  paintPulpClouds(ctx, r, 68, 62, 0.06, (v) => {
    const lum = Math.round(122 + v * 66);
    return `rgb(${lum},${lum - 3},${lum - 10})`;
  });

  paintGrainLayers(ctx, 0.11, 0.07);
  paintEdgeVignette(ctx, 18, "rgba(105,88,62,0.10)", "rgba(105,88,62,0)");
}

/** 绘制暗色模式天然原浆褐色牛皮纸纯颗粒底纹 */
function paintKraftPaper(ctx: CanvasRenderingContext2D, seed: number) {
  const r = mulberry(seed + 41);
  ctx.fillStyle = "#be9b74";
  ctx.fillRect(0, 0, PAPER_TEX_W, PAPER_TEX_H);

  paintPulpClouds(ctx, r, 24, 22, 0.14, (v) => {
    const red = Math.round(166 + v * 58);
    const grn = Math.round(128 + v * 46);
    const blu = Math.round(88 + v * 32);
    return `rgb(${red},${grn},${blu})`;
  });
  paintPulpClouds(ctx, r, 68, 62, 0.1, (v) => {
    const red = Math.round(154 + v * 68);
    const grn = Math.round(118 + v * 52);
    const blu = Math.round(78 + v * 38);
    return `rgb(${red},${grn},${blu})`;
  });

  paintGrainLayers(ctx, 0.14, 0.09);

  ctx.save();
  for (let i = 0; i < 140; i++) {
    const x = r() * PAPER_TEX_W;
    const y = r() * PAPER_TEX_H;
    const rad = 0.35 + r() * 0.35;
    ctx.fillStyle = `rgba(76,44,18,${0.1 + r() * 0.08})`;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  paintEdgeVignette(ctx, 18, "rgba(68,40,16,0.14)", "rgba(68,40,16,0)");
}

function normField(arr: Float32Array) {
  const n = arr.length;
  let mean = 0;
  for (let i = 0; i < n; i++) mean += arr[i];
  mean /= n;
  let max = 1e-6;
  for (let i = 0; i < n; i++) max = Math.max(max, Math.abs(arr[i] - mean));
  for (let i = 0; i < n; i++) arr[i] = (arr[i] - mean) / max;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const CREASE_COLS = 132;
const CREASE_ROWS = 121;
let cachedCreaseSeed: number | null = null;
let cachedCreaseGrid: Float32Array | null = null;

function getSharedCreaseGrid(seed: number): Float32Array {
  if (cachedCreaseGrid && cachedCreaseSeed === seed) {
    return cachedCreaseGrid;
  }

  const { folds, ridges } = createCrumpleFieldParams(seed, SHEET_ASPECT);
  const total = CREASE_COLS * CREASE_ROWS;
  const foldGrid = new Float32Array(total);
  const crinkGrid = new Float32Array(total);
  const creaseGrid = new Float32Array(total);

  for (let row = 0; row < CREASE_ROWS; row++) {
    const y = 0.5 - row / (CREASE_ROWS - 1);
    const rowOff = row * CREASE_COLS;
    for (let col = 0; col < CREASE_COLS; col++) {
      const x = (col / (CREASE_COLS - 1) - 0.5) * SHEET_ASPECT;
      let f = 0;
      for (let k = 0; k < folds.length; k++) {
        const fl = folds[k];
        f += fl.amp * Math.abs(x * fl.nx + y * fl.ny - fl.c);
      }
      foldGrid[rowOff + col] = f;
    }
  }

  for (let k = 0; k < ridges.length; k++) {
    const rd = ridges[k];
    const rBound = rd.w + rd.len;
    const minCol = Math.max(
      0,
      Math.floor(((rd.px - rBound) / SHEET_ASPECT + 0.5) * (CREASE_COLS - 1))
    );
    const maxCol = Math.min(
      CREASE_COLS - 1,
      Math.ceil(((rd.px + rBound) / SHEET_ASPECT + 0.5) * (CREASE_COLS - 1))
    );
    const minRow = Math.max(0, Math.floor((0.5 - (rd.py + rBound)) * (CREASE_ROWS - 1)));
    const maxRow = Math.min(CREASE_ROWS - 1, Math.ceil((0.5 - (rd.py - rBound)) * (CREASE_ROWS - 1)));

    for (let row = minRow; row <= maxRow; row++) {
      const y = 0.5 - row / (CREASE_ROWS - 1);
      const dy = y - rd.py;
      const rowOff = row * CREASE_COLS;
      for (let col = minCol; col <= maxCol; col++) {
        const x = (col / (CREASE_COLS - 1) - 0.5) * SHEET_ASPECT;
        const dx = x - rd.px;
        const d = dx * rd.nx + dy * rd.ny;
        const al = dx * -rd.ny + dy * rd.nx;
        const win = 1 - (al / rd.len) ** 2;
        if (win > 0) {
          crinkGrid[rowOff + col] += rd.amp * Math.max(0, 1 - Math.abs(d) / rd.w) * win;
        }
      }
    }
  }

  normField(foldGrid);
  normField(crinkGrid);
  for (let i = 0; i < total; i++) {
    creaseGrid[i] = foldGrid[i] * 0.65 + crinkGrid[i] * 0.45;
  }

  cachedCreaseSeed = seed;
  cachedCreaseGrid = creaseGrid;
  return creaseGrid;
}

const LUT_SIZE = 512;
const LUT_MIN = 0.4;
const LUT_MAX = 1.6;
const LUT_INV_STEP = (LUT_SIZE - 1) / (LUT_MAX - LUT_MIN);

function buildPowLut(exp: number): Float32Array {
  const lut = new Float32Array(LUT_SIZE);
  for (let i = 0; i < LUT_SIZE; i++) {
    const s = LUT_MIN + (i / (LUT_SIZE - 1)) * (LUT_MAX - LUT_MIN);
    lut[i] = Math.pow(s, exp);
  }
  return lut;
}

const POW_LUTS = {
  lightR: buildPowLut(0.96),
  lightB: buildPowLut(1.05),
  darkR: buildPowLut(0.92),
  darkG: buildPowLut(1.01),
  darkB: buildPowLut(1.12),
};

function sampleLut(lut: Float32Array, s: number): number {
  const idx = Math.max(0, Math.min(LUT_SIZE - 1, ((s - LUT_MIN) * LUT_INV_STEP) | 0));
  return lut[idx];
}

/**
 * 基于与 3D 纸团同源的皱褶高度场烘焙法线漫反射光影图，
 * 预计算查找表消除每像素数百万次 Math.pow，计算耗时降至毫秒级。
 */
function bakeCrumpledCardUrl(
  baseCanvas: HTMLCanvasElement,
  seed: number,
  options: { aw: number; warmShade: boolean }
): string {
  const creaseGrid = getSharedCreaseGrid(seed);
  const total = CREASE_COLS * CREASE_ROWS;

  const lLen = Math.hypot(-0.38, 0.5, 0.78);
  const lx = -0.38 / lLen;
  const ly = 0.5 / lLen;
  const lz = 0.78 / lLen;

  const dxStep = SHEET_ASPECT / (CREASE_COLS - 1);
  const dyStep = 1.0 / (CREASE_ROWS - 1);
  const aw = options.aw;

  const shadeGrid = new Float32Array(total);
  let shadeSum = 0;

  for (let row = 0; row < CREASE_ROWS; row++) {
    const rUp = Math.max(0, row - 1);
    const rDn = Math.min(CREASE_ROWS - 1, row + 1);
    const ySpan = (rDn - rUp) * dyStep;
    const rowOff = row * CREASE_COLS;
    for (let col = 0; col < CREASE_COLS; col++) {
      const cL = Math.max(0, col - 1);
      const cR = Math.min(CREASE_COLS - 1, col + 1);
      const xSpan = (cR - cL) * dxStep;

      const dcx = (creaseGrid[rowOff + cR] - creaseGrid[rowOff + cL]) / xSpan;
      const dcy = (creaseGrid[rUp * CREASE_COLS + col] - creaseGrid[rDn * CREASE_COLS + col]) / ySpan;

      const nx = -aw * dcx;
      const ny = -aw * dcy;
      const nInv = 1 / Math.hypot(nx, ny, 1);
      const nnx = nx * nInv;
      const nny = ny * nInv;
      const nnz = nInv;

      const ndl = nnx * lx + nny * ly + nnz * lz;
      const diff = Math.max(0, Math.min(1, (ndl + 0.18) / 1.18));
      const hemi = 0.5 + 0.5 * nny;
      const aoSheet = 0.93 + 0.07 * smoothstep(-0.8, 0.5, creaseGrid[rowOff + col]);
      const raw = (0.58 + 0.48 * diff + 0.04 * hemi) * aoSheet;
      shadeGrid[rowOff + col] = raw;
      shadeSum += raw;
    }
  }

  const meanShade = shadeSum / total;
  for (let i = 0; i < total; i++) {
    shadeGrid[i] /= meanShade;
  }

  const outCanvas = document.createElement("canvas");
  outCanvas.width = PAPER_TEX_W;
  outCanvas.height = PAPER_TEX_H;
  const outCtx = outCanvas.getContext("2d")!;
  outCtx.drawImage(baseCanvas, 0, 0);

  const img = outCtx.getImageData(0, 0, PAPER_TEX_W, PAPER_TEX_H);
  const px = img.data;
  const xScale = (CREASE_COLS - 1) / (PAPER_TEX_W - 1);
  const yScale = (CREASE_ROWS - 1) / (PAPER_TEX_H - 1);
  const warm = options.warmShade;

  for (let py = 0; py < PAPER_TEX_H; py++) {
    const gy = py * yScale;
    const r0 = gy | 0;
    const r1 = r0 + 1 < CREASE_ROWS ? r0 + 1 : r0;
    const ty = gy - r0;
    const off0 = r0 * CREASE_COLS;
    const off1 = r1 * CREASE_COLS;

    for (let pxIdx = 0; pxIdx < PAPER_TEX_W; pxIdx++) {
      const gx = pxIdx * xScale;
      const c0 = gx | 0;
      const c1 = c0 + 1 < CREASE_COLS ? c0 + 1 : c0;
      const tx = gx - c0;

      const s00 = shadeGrid[off0 + c0];
      const s10 = shadeGrid[off0 + c1];
      const s01 = shadeGrid[off1 + c0];
      const s11 = shadeGrid[off1 + c1];
      const s = (s00 * (1 - tx) + s10 * tx) * (1 - ty) + (s01 * (1 - tx) + s11 * tx) * ty;

      const idx = (py * PAPER_TEX_W + pxIdx) * 4;
      const sr = warm ? sampleLut(POW_LUTS.darkR, s) : sampleLut(POW_LUTS.lightR, s);
      const sg = warm ? sampleLut(POW_LUTS.darkG, s) : s;
      const sb = warm ? sampleLut(POW_LUTS.darkB, s) : sampleLut(POW_LUTS.lightB, s);

      px[idx] = Math.min(255, (px[idx] * sr + 0.5) | 0);
      px[idx + 1] = Math.min(255, (px[idx + 1] * sg + 0.5) | 0);
      px[idx + 2] = Math.min(255, (px[idx + 2] * sb + 0.5) | 0);
    }
  }

  outCtx.putImageData(img, 0, 0);
  return outCanvas.toDataURL("image/jpeg", 0.91);
}

let cachedBaseCanvases: PaperBaseCanvases | null = null;
let cachedLightUrl: string | null = null;
let cachedDarkUrl: string | null = null;

/** 单例生成并缓存 3D 纸团所需的亮/暗纸浆颗粒底纹 Canvas */
export function getPaperBaseCanvases(seed = DEFAULT_SEED): PaperBaseCanvases {
  if (cachedBaseCanvases) return cachedBaseCanvases;

  const lightCanvas = document.createElement("canvas");
  lightCanvas.width = PAPER_TEX_W;
  lightCanvas.height = PAPER_TEX_H;
  paintStationeryPaper(lightCanvas.getContext("2d")!, seed);

  const darkCanvas = document.createElement("canvas");
  darkCanvas.width = PAPER_TEX_W;
  darkCanvas.height = PAPER_TEX_H;
  paintKraftPaper(darkCanvas.getContext("2d")!, seed);

  cachedBaseCanvases = { lightCanvas, darkCanvas };
  return cachedBaseCanvases;
}

/** 按需烘焙当前激活主题的折叠卡片纹理，避免同时烘焙两张大图 */
export function getBakedCardTextureUrl(
  mode: "light" | "dark",
  seed = DEFAULT_SEED
): string {
  const { lightCanvas, darkCanvas } = getPaperBaseCanvases(seed);
  if (mode === "dark") {
    if (!cachedDarkUrl) {
      cachedDarkUrl = bakeCrumpledCardUrl(darkCanvas, seed, { aw: 0.0185, warmShade: true });
    }
    return cachedDarkUrl;
  }
  if (!cachedLightUrl) {
    cachedLightUrl = bakeCrumpledCardUrl(lightCanvas, seed, { aw: 0.0155, warmShade: false });
  }
  return cachedLightUrl;
}

export function getSharedPaperTextures(seed = DEFAULT_SEED): SharedPaperTextures {
  const { lightCanvas, darkCanvas } = getPaperBaseCanvases(seed);
  return {
    lightUrl: getBakedCardTextureUrl("light", seed),
    darkUrl: getBakedCardTextureUrl("dark", seed),
    lightCanvas,
    darkCanvas,
  };
}
