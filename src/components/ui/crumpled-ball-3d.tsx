"use client";

import * as React from "react";
import * as THREE from "three";
import gsap from "gsap";

export const SHEET_ASPECT = 348 / 318;
const CW = 1000;
const CH = 914;

export interface PaperStageLayout {
  compact: boolean;
  ballSize: number;
  ballX: number;
  ballY: number;
  sheetW: number;
  sheetH: number;
  openX: number;
  openY: number;
}

export interface CrumpledPaperStageHandle {
  tilt: (nx: number, ny: number) => void;
}

export interface CrumpledPaperStageProps {
  isVisible: boolean;
  isOpen: boolean;
  reducedMotion?: boolean;
  stageHandleRef?: React.MutableRefObject<CrumpledPaperStageHandle | null>;
  onLayoutChange?: (layout: PaperStageLayout) => void;
  onWebGLStatus?: (ok: boolean) => void;
  className?: string;
}

/** 根据当前视口尺寸计算纸团停驻点与展开信纸矩形区域 */
export function computePaperStageLayout(W: number, H: number): PaperStageLayout {
  const safeW = Math.max(W, 1);
  const safeH = Math.max(H, 1);
  const compact = safeW < 640;
  const ballSize = compact ? 80 : 68;
  const rightInset = compact ? 20 : 32;
  const ballX = safeW - rightInset - ballSize / 2;
  const ballY = safeH - 24 - ballSize / 2;

  const mx = safeW < 370 ? 12 : 20;
  const mt = 56;
  const mb = 24;

  let sheetW = Math.min(348, Math.max(240, safeW - mx * 2));
  let sheetH = sheetW / SHEET_ASPECT;
  const maxH = Math.max(260, safeH - mt - mb);
  if (sheetH > maxH) {
    sheetH = maxH;
    sheetW = sheetH * SHEET_ASPECT;
  }

  const openBottomInset = compact ? 36 : 24;
  const sheetRightInset = safeW < 370 ? mx : rightInset;
  const openX = Math.max(mx + sheetW / 2, safeW - sheetRightInset - sheetW / 2);
  const openY = Math.max(mt + sheetH / 2, safeH - openBottomInset - sheetH / 2);

  return { compact, ballSize, ballX, ballY, sheetW, sheetH, openX, openY };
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

let grainTile: HTMLCanvasElement | null = null;
function grain() {
  if (grainTile) return grainTile;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const img = g.createImageData(256, 256);
  const r = mulberry(11);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (r() - 0.5) * 90;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  grainTile = c;
  return c;
}

function paperBase(ctx: CanvasRenderingContext2D, color: string, seed: number, fibre = 1) {
  const r = mulberry(seed);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, CW, CH);

  const blot = document.createElement("canvas");
  blot.width = 14;
  blot.height = 18;
  const b = blot.getContext("2d")!;
  for (let y = 0; y < 18; y++) {
    for (let x = 0; x < 14; x++) {
      const v = Math.round(118 + r() * 54);
      b.fillStyle = `rgb(${v},${v - 5},${v - 14})`;
      b.fillRect(x, y, 1, 1);
    }
  }
  ctx.save();
  ctx.globalAlpha = 0.055 * fibre;
  ctx.globalCompositeOperation = "multiply";
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(blot, 0, 0, CW, CH);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.065;
  ctx.globalCompositeOperation = "overlay";
  ctx.fillStyle = ctx.createPattern(grain(), "repeat")!;
  ctx.fillRect(0, 0, CW, CH);
  ctx.restore();

  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i < 480 * fibre; i++) {
    const x = r() * CW;
    const y = r() * CH;
    const a = r() * Math.PI * 2;
    const l = 6 + r() * 24;
    ctx.strokeStyle =
      r() < 0.5
        ? `rgba(120,100,72,${0.045 + r() * 0.055})`
        : `rgba(255,255,255,${0.12 + r() * 0.12})`;
    ctx.lineWidth = 0.6 + r() * 0.75;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + Math.cos(a + 0.6) * l * 0.5,
      y + Math.sin(a + 0.6) * l * 0.5,
      x + Math.cos(a) * l,
      y + Math.sin(a) * l
    );
    ctx.stroke();
  }
  ctx.restore();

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
    g.addColorStop(0, "rgba(105,88,62,0.11)");
    g.addColorStop(1, "rgba(105,88,62,0)");
    ctx.fillStyle = g;
    ctx.fillRect(rx, ry, rw, rh);
  };
  edge(0, 0, 24, 0, 0, 0, 24, CH);
  edge(CW, 0, CW - 24, 0, CW - 24, 0, 24, CH);
  edge(0, 0, 0, 24, 0, 0, CW, 24);
  edge(0, CH, 0, CH - 24, 0, CH - 24, CW, 24);
}

/** 生成纯手工棉纸纹理（保留自然纸纤维、微晕染与折痕光影，无内圈框线与横纹） */
function paintStationeryPaper(ctx: CanvasRenderingContext2D, seed: number) {
  paperBase(ctx, "#f6f3eb", seed, 0.95);
}

const SEG_X = 88;
const SEG_Y = 110;
const HALF_DIAG = Math.hypot(SHEET_ASPECT / 2, 0.5);
const C0 = 0.55;
const R_BALL = (HALF_DIAG * C0) / (0.95 * Math.PI);

function crumpleGeometry(seed: number) {
  const g = new THREE.PlaneGeometry(SHEET_ASPECT, 1, SEG_X, SEG_Y);
  const pos = g.attributes.position;
  const n = pos.count;
  const r = mulberry(seed);
  const hx = SHEET_ASPECT / 2;
  const hy = 0.5;

  const folds = Array.from({ length: 22 }, () => {
    const a = r() * Math.PI * 2;
    return {
      nx: Math.cos(a),
      ny: Math.sin(a),
      c: (r() - 0.5) * 0.9,
      amp: (r() * 2 - 1) * (0.4 + r() * 0.6),
    };
  });
  const ridges = Array.from({ length: 170 }, () => {
    const a = r() * Math.PI * 2;
    return {
      px: (r() - 0.5) * SHEET_ASPECT * 1.1,
      py: (r() - 0.5) * 1.1,
      nx: Math.cos(a),
      ny: Math.sin(a),
      w: 0.024 + r() * 0.04,
      len: 0.06 + r() * 0.28,
      amp: r() * 2 - 1,
    };
  });
  const planes = (count: number, spread: number) =>
    Array.from({ length: count }, () => {
      const z = r() * 2 - 1;
      const a = r() * Math.PI * 2;
      const s = Math.sqrt(1 - z * z);
      return {
        x: s * Math.cos(a),
        y: s * Math.sin(a),
        z,
        c: (r() - 0.5) * spread,
        amp: r() * 2 - 1,
      };
    });
  const facetSets = [planes(10, 1.2), planes(60, 1.6), planes(170, 1.9)];

  const dir = new Float32Array(n * 2);
  const qBall = new Float32Array(n * 2);
  const layer = new Float32Array(n);
  const fold = new Float32Array(n);
  const crink = new Float32Array(n);
  const ball = new Float32Array(n);
  const ballSets = facetSets.map(() => new Float32Array(n));
  const delay = new Float32Array(n);
  const jit = new Float32Array(n * 2);

  for (let i = 0; i < n; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const L = Math.hypot(x, y);
    dir[i * 2] = L > 1e-6 ? x / L : 1;
    dir[i * 2 + 1] = L > 1e-6 ? y / L : 0;

    const a = x / hx;
    const b = y / hy;
    let rd = 0;
    let phi = 0;
    if (a * a > b * b) {
      rd = a;
      phi = (Math.PI / 4) * (b / a);
    } else if (b !== 0) {
      rd = b;
      phi = Math.PI / 2 - (Math.PI / 4) * (a / b);
    }
    qBall[i * 2] = rd * Math.cos(phi);
    qBall[i * 2 + 1] = rd * Math.sin(phi);
    delay[i] = Math.abs(rd);

    let f = 0;
    for (const k of folds) f += k.amp * Math.abs(x * k.nx + y * k.ny - k.c);
    fold[i] = f;
    let c = 0;
    for (const k of ridges) {
      const d = (x - k.px) * k.nx + (y - k.py) * k.ny;
      const al = (x - k.px) * -k.ny + (y - k.py) * k.nx;
      const win = 1 - (al / k.len) ** 2;
      if (win > 0) c += k.amp * Math.max(0, 1 - Math.abs(d) / k.w) * win;
    }
    crink[i] = c;
  }

  const tri = (v: number) => 1 - 4 * Math.abs((((v + 0.25) % 1) + 1) % 1 - 0.5);
  const saw = (v: number) => {
    const f = ((v % 1) + 1) % 1;
    return f < 0.8 ? -1 + (f / 0.8) * 2 : 1 - ((f - 0.8) / 0.2) * 2;
  };
  const pleats = Array.from({ length: 22 }, () => {
    const a = r() * Math.PI * 2;
    const lam = 0.045 + r() * 0.16;
    const turn = (r() - 0.5) * 1.0;
    return {
      mx: Math.cos(a),
      my: Math.sin(a),
      nx: Math.cos(a + turn),
      ny: Math.sin(a + turn),
      lam,
      amp: lam * (0.04 + r() * 0.05),
      ph: r(),
    };
  });
  const surf = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const qx0 = qBall[i * 2];
    const qy0 = qBall[i * 2 + 1];
    surf[i * 2] = qx0;
    surf[i * 2 + 1] = qy0;
    let wx = 0;
    let wy = 0;
    let h = 0;
    for (const k of pleats) {
      const v = (qx0 * k.mx + qy0 * k.my) / k.lam + k.ph;
      const t = saw(v);
      wx += k.amp * k.nx * t;
      wy += k.amp * k.ny * t;
      h += (k.amp / k.lam) * tri(v + 0.25);
    }
    qBall[i * 2] = qx0 + wx;
    qBall[i * 2 + 1] = qy0 + wy;
    layer[i] = h;
  }
  for (let i = 0; i < n; i++) {
    const qx = surf[i * 2];
    const qy = surf[i * 2 + 1];
    const qd = Math.hypot(qx, qy);
    const th = qd * 0.95 * Math.PI;
    const sx = qd > 1e-6 ? (Math.sin(th) * qx) / qd : 0;
    const sy = qd > 1e-6 ? (Math.sin(th) * qy) / qd : 0;
    const sz = Math.cos(th);
    facetSets.forEach((set, j) => {
      let hb = 0;
      for (const k of set) hb += k.amp * Math.abs(sx * k.x + sy * k.y + sz * k.z - k.c);
      ballSets[j][i] = hb;
    });
  }
  for (let i = 0; i < n * 2; i++) qBall[i] *= HALF_DIAG;

  const norm = (arr: Float32Array) => {
    let mean = 0;
    for (let i = 0; i < n; i++) mean += arr[i];
    mean /= n;
    let max = 1e-6;
    for (let i = 0; i < n; i++) max = Math.max(max, Math.abs(arr[i] - mean));
    for (let i = 0; i < n; i++) arr[i] = (arr[i] - mean) / max;
  };
  norm(fold);
  norm(crink);
  norm(layer);
  ballSets.forEach(norm);
  for (let i = 0; i < n; i++) ball[i] = ballSets[0][i] * 0.8 + ballSets[1][i] * 0.45 + ballSets[2][i] * 0.2;
  const crease = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    crease[i] = fold[i] * 0.65 + crink[i] * 0.45;
    delay[i] = Math.min(
      1,
      Math.max(0, delay[i] * 0.78 + (0.5 + layer[i] * 0.5) * 0.1 + (0.5 - crease[i] * 0.5) * 0.12)
    );
    jit[i * 2] = dir[i * 2 + 1] * crink[i] + dir[i * 2] * fold[i] * 0.4;
    jit[i * 2 + 1] = -dir[i * 2] * crink[i] + dir[i * 2 + 1] * fold[i] * 0.4;
  }

  g.setAttribute("aQBall", new THREE.BufferAttribute(qBall, 2));
  g.setAttribute("aLayer", new THREE.BufferAttribute(layer, 1));
  g.setAttribute("aCrease", new THREE.BufferAttribute(crease, 1));
  g.setAttribute("aBall", new THREE.BufferAttribute(ball, 1));
  g.setAttribute("aDelay", new THREE.BufferAttribute(delay, 1));
  g.setAttribute("aJit", new THREE.BufferAttribute(jit, 2));
  return g;
}

const SHEET_VERT = /* glsl */ `
uniform float uT;
uniform float uK;
uniform float uRB;
uniform vec2 uSquash;
attribute vec2 aQBall;
attribute float aLayer;
attribute float aCrease;
attribute float aBall;
attribute float aDelay;
attribute vec2 aJit;
varying vec2 vUv;
varying vec3 vWorld;
varying float vBallness;
varying float vCrease;
void main() {
  const float SPREAD = 0.38;
  float p = clamp(uT * (1.0 + SPREAD) - aDelay * SPREAD, 0.0, 1.0);
  float u = 1.0 - (1.0 - p) * (1.0 - p);
  float relax = smoothstep(0.42, 1.0, uT);
  float c = mix(mix(${C0.toFixed(3)}, 0.9, smoothstep(0.04, 0.8, p)), 1.0, relax);
  float k = uK * pow(1.0 - u, 2.2);
  vec2 q = mix(aQBall, position.xy, u);
  float L = length(q) * c;
  vec2 dir = q / max(length(q), 1e-6);
  float th = min(L * k, 3.1);
  vec3 P = k > 1e-4 ? vec3(dir * sin(th) / k, (cos(th) - 1.0) / k) : vec3(dir * L, -0.5 * L * L * k);
  vec3 N = vec3(dir * sin(th), cos(th));
  float ballness = pow(1.0 - u, 1.5);
  float aw = mix(0.22 * uRB, 0.065, smoothstep(0.0, 0.45, p));
  aw = mix(aw, 0.0085, relax);
  P += N * (aBall * 0.36 * uRB * ballness + aLayer * 0.09 * uRB * ballness + aCrease * aw);
  P.xy += aJit * 0.022 * (1.0 - relax) * (1.0 - ballness * 0.7);
  P.z += uRB * (1.0 - u);
  P.xy *= mix(uSquash, vec2(1.0), u);
  vBallness = ballness;
  vCrease = mix(aCrease, aBall, ballness);
  vUv = uv;
  vec4 w = modelMatrix * vec4(P, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const SHEET_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uBack;
uniform float uAlpha;
uniform float uGloss;
uniform vec3 uCam;
varying vec2 vUv;
varying vec3 vWorld;
varying float vBallness;
varying float vCrease;
void main() {
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  vec3 V = normalize(uCam - vWorld);
  if (dot(n, V) < 0.0) n = -n;
  vec3 tex = texture2D(uMap, vUv).rgb;
  vec3 base = gl_FrontFacing ? tex : mix(uBack, tex, 0.16);
  vec3 L = normalize(vec3(-0.38, 0.5, 0.78));
  float ndl = dot(n, L);
  float diff = clamp((ndl + 0.18) / 1.18, 0.0, 1.0);
  float hemi = 0.5 + 0.5 * n.y;
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(n, H), 0.0), 48.0) * mix(0.06, uGloss, vBallness);
  float aoSheet = 0.955 + 0.045 * smoothstep(-0.8, 0.5, vCrease);
  float aoBall = 0.84 + 0.16 * smoothstep(-0.8, 0.5, vCrease);
  float ao = mix(aoSheet, aoBall, vBallness);
  float rim = mix(1.0, 0.9 + 0.1 * clamp(dot(n, V), 0.0, 1.0), vBallness);
  vec3 col = base * (0.58 + 0.48 * diff + 0.04 * hemi) * ao * rim + spec;
  gl_FragColor = vec4(col, uAlpha);
}
`;

const SHADOW_VERT = /* glsl */ `
uniform vec2 uSize;
varying vec2 vP;
void main() {
  vP = position.xy * uSize;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 0.0, 1.0);
}
`;

const SHADOW_FRAG = /* glsl */ `
uniform vec2 uHalf;
uniform float uRad;
uniform vec4 uC;
uniform vec4 uA;
uniform float uAlpha;
varying vec2 vP;
float box(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
void main() {
  float dc = box(vP - uC.xy, uHalf, uRad);
  float da = box(vP - uA.xy, uHalf, uRad);
  float a = uC.w * (1.0 - smoothstep(-uC.z * 0.6, uC.z, dc)) + uA.w * (1.0 - smoothstep(-uA.z * 0.5, uA.z, da));
  gl_FragColor = vec4(0.08, 0.06, 0.04, a * uAlpha);
}
`;

const BASE_ROT = { rx: -0.25, ry: 0.48, rz: -0.06 };

/**
 * 全屏 WebGL 3D 纸张舞台：静止时渲染右下角 3D 纸团，点击后将同一张纸物理展开为带折痕的信笺纸面，关闭时揉搓回纸团。
 */
export function CrumpledPaperStage({
  isVisible,
  isOpen,
  reducedMotion = false,
  stageHandleRef,
  onLayoutChange,
  onWebGLStatus,
  className,
}: CrumpledPaperStageProps) {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const callbacksRef = React.useRef({ onLayoutChange, onWebGLStatus });
  const stageRef = React.useRef<{
    setVisible: (v: boolean) => void;
    setOpen: (o: boolean) => void;
    tilt: (nx: number, ny: number) => void;
  } | null>(null);
  const propsRef = React.useRef({ isVisible, isOpen, reducedMotion });

  React.useEffect(() => {
    callbacksRef.current = { onLayoutChange, onWebGLStatus };
  }, [onLayoutChange, onWebGLStatus]);

  React.useEffect(() => {
    propsRef.current = { isVisible, isOpen, reducedMotion };
  }, [isVisible, isOpen, reducedMotion]);

  React.useEffect(() => {
    if (!stageHandleRef) return;
    stageHandleRef.current = {
      tilt(nx: number, ny: number) {
        stageRef.current?.tilt(nx, ny);
      },
    };
    return () => {
      stageHandleRef.current = null;
    };
  }, [stageHandleRef]);

    React.useEffect(() => {
      const host = hostRef.current;
      if (!host) return;
      let disposed = false;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          premultipliedAlpha: false,
          preserveDrawingBuffer: true,
        });
      } catch {
        callbacksRef.current.onWebGLStatus?.(false);
        return;
      }

      callbacksRef.current.onWebGLStatus?.(true);
      renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.autoClear = false;
      renderer.setClearColor(0x000000, 0);

      const el = renderer.domElement;
      el.style.width = "100%";
      el.style.height = "100%";
      el.style.display = "block";
      el.style.pointerEvents = "none";
      host.appendChild(el);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(24, 1, 10, 20000);
      const aniso = renderer.capabilities.getMaxAnisotropy();

      const seed = 1013 + 2 * 7919;
      const r = mulberry(seed + 5);

      const texCanvas = document.createElement("canvas");
      texCanvas.width = CW;
      texCanvas.height = CH;
      paintStationeryPaper(texCanvas.getContext("2d")!, seed);

      const tex = new THREE.CanvasTexture(texCanvas);
      tex.colorSpace = THREE.NoColorSpace;
      tex.anisotropy = aniso;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;

      const geom = crumpleGeometry(seed);
      const sheetUniforms = {
        uT: { value: 0 },
        uK: { value: 1 / R_BALL },
        uRB: { value: R_BALL },
        uSquash: { value: new THREE.Vector2(0.96 + r() * 0.08, 1.04 + r() * 0.12) },
        uMap: { value: tex as THREE.Texture },
        uBack: { value: new THREE.Color("#ece6d8") },
        uAlpha: { value: 1 },
        uGloss: { value: 0.24 },
        uCam: { value: new THREE.Vector3() },
      };
      const sheetMat = new THREE.ShaderMaterial({
        uniforms: sheetUniforms,
        vertexShader: SHEET_VERT,
        fragmentShader: SHEET_FRAG,
        side: THREE.DoubleSide,
        transparent: true,
      });
      const mesh = new THREE.Mesh(geom, sheetMat);
      mesh.frustumCulled = false;
      scene.add(mesh);

      const shadowUniforms = {
        uSize: { value: new THREE.Vector2(1, 1) },
        uHalf: { value: new THREE.Vector2(1, 1) },
        uRad: { value: 1 },
        uC: { value: new THREE.Vector4() },
        uA: { value: new THREE.Vector4() },
        uAlpha: { value: 1 },
      };
      const shadowGeom = new THREE.PlaneGeometry(1, 1);
      const shadowMat = new THREE.ShaderMaterial({
        uniforms: shadowUniforms,
        vertexShader: SHADOW_VERT,
        fragmentShader: SHADOW_FRAG,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
      const shadow = new THREE.Mesh(shadowGeom, shadowMat);
      shadow.renderOrder = -10;
      shadow.frustumCulled = false;
      scene.add(shadow);

      let W = Math.max(host.clientWidth || window.innerWidth, 1);
      let H = Math.max(host.clientHeight || window.innerHeight, 1);
      let layout = computePaperStageLayout(W, H);
      callbacksRef.current.onLayoutChange?.(layout);

      const state = {
        t: propsRef.current.isOpen ? 1 : 0,
        roll: propsRef.current.isVisible ? 0 : 1,
        opacity: propsRef.current.isVisible ? 1 : 0,
        tiltX: 0,
        tiltY: 0,
      };

      let raf = 0;
      let renderPending = false;

      const drawFrame = () => {
        renderPending = false;
        if (disposed) return;

        const e = state.t;
        const roll = state.roll;
        const Hs = layout.sheetH;
        const ballScale = layout.ballSize / (2 * R_BALL * 1.12);
        const grow = Math.min(1, Math.max(0, (e - 0.16) / 0.76));
        const smoothGrow = grow * grow * (3 - 2 * grow);
        const scale = ballScale + (Hs - ballScale) * smoothGrow;

        const lift = Math.sin(Math.PI * e) * 0.11 * Hs;
        const cx = layout.ballX + roll * 340 + (layout.openX - (layout.ballX + roll * 340)) * e;
        const cy = layout.ballY + (layout.openY - layout.ballY) * e;

        mesh.position.set(cx - W / 2, H / 2 - cy, lift);
        mesh.scale.setScalar(scale);
        mesh.rotation.set(
          BASE_ROT.rx * (1 - e) + Math.sin(Math.PI * e) * 0.24 + state.tiltX * e,
          BASE_ROT.ry * (1 - e) + state.tiltY * e,
          (BASE_ROT.rz - roll * 9.08) * (1 - e)
        );

        sheetUniforms.uT.value = e;
        sheetUniforms.uAlpha.value = state.opacity;
        sheetUniforms.uCam.value.copy(camera.position);

        const isShown = state.opacity > 0.005;
        const D = layout.ballSize;
        const k = e * e * (3 - 2 * e);
        const kr = Math.max(0, (e - 0.55) / 0.45) ** 2;
        const hw = D * 0.4 + (layout.sheetW / 2 - D * 0.4) * k;
        const hh = D * 0.42 + (layout.sheetH / 2 - D * 0.42) * k;
        const air = lift / Math.max(Hs, 1);

        shadowUniforms.uHalf.value.set(hw, hh);
        shadowUniforms.uRad.value = Math.min(hw, hh) * (1 - kr) + 4 * kr;
        shadowUniforms.uC.value.set(
          D * 0.05 + (2 - D * 0.05) * k + air * 36,
          -(D * 0.08 + (5 - D * 0.08) * k) - air * 44,
          D * 0.1 + (4 - D * 0.1) * k + air * 52,
          (0.42 - 0.16 * k) * state.opacity
        );
        shadowUniforms.uA.value.set(
          D * 0.12 + (8 - D * 0.12) * k + air * 60,
          -(D * 0.18 + (16 - D * 0.18) * k) - air * 78,
          D * 0.34 + (32 - D * 0.34) * k + air * 100,
          (0.24 - 0.04 * k) * state.opacity
        );
        const ext = Math.max(hw, hh) * 2 + 400;
        shadowUniforms.uSize.value.set(ext, ext);
        shadowUniforms.uAlpha.value = isShown ? 1 : 0;
        shadow.position.set(mesh.position.x, mesh.position.y, 0);

        renderer.clear();
        if (!isShown) return;

        mesh.visible = false;
        shadow.visible = true;
        renderer.render(scene, camera);

        renderer.clearDepth();
        mesh.visible = true;
        shadow.visible = false;
        renderer.render(scene, camera);
      };

      const requestRender = () => {
        if (disposed || renderPending) return;
        renderPending = true;
        raf = requestAnimationFrame(drawFrame);
      };

      const onResize = () => {
        if (!host || disposed) return;
        const w = host.clientWidth;
        const h = host.clientHeight;
        if (w > 0 && h > 0) {
          W = w;
          H = h;
          layout = computePaperStageLayout(w, h);
          callbacksRef.current.onLayoutChange?.(layout);
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.position.set(0, 0, h / 2 / Math.tan(THREE.MathUtils.degToRad(12)));
          camera.near = 10;
          camera.far = camera.position.z * 4;
          camera.updateProjectionMatrix();
          drawFrame();
        }
      };

      onResize();
      const ro = new ResizeObserver(onResize);
      ro.observe(host);

      stageRef.current = {
        setVisible(visible: boolean) {
          const reduced = propsRef.current.reducedMotion;
          if (reduced) {
            gsap.to(state, {
              roll: 0,
              opacity: visible ? 1 : 0,
              duration: 0.18,
              overwrite: "auto",
              onUpdate: requestRender,
            });
            return;
          }
          if (visible) {
            gsap.to(state, {
              roll: 0,
              duration: 1.22,
              ease: "power3.out",
              overwrite: "auto",
              onUpdate: requestRender,
            });
            gsap.to(state, {
              opacity: 1,
              duration: 0.36,
              ease: "power1.out",
              overwrite: "auto",
              onUpdate: requestRender,
            });
          } else {
            gsap.to(state, {
              roll: 1,
              duration: 0.84,
              ease: "power2.in",
              overwrite: "auto",
              onUpdate: requestRender,
            });
            gsap.to(state, {
              opacity: 0,
              duration: 0.34,
              ease: "power1.in",
              overwrite: "auto",
              onUpdate: requestRender,
            });
          }
        },
        setOpen(open: boolean) {
          const reduced = propsRef.current.reducedMotion;
          if (reduced) {
            gsap.set(state, { t: open ? 1 : 0, tiltX: 0, tiltY: 0 });
            requestRender();
            return;
          }
          const dist = Math.abs(state.t - (open ? 1 : 0));
          if (dist < 1e-4) return;
          gsap.to(state, {
            t: open ? 1 : 0,
            duration: (open ? 0.84 : 0.72) * Math.max(0.45, dist),
            ease: open ? "power2.inOut" : "power3.inOut",
            overwrite: "auto",
            onUpdate: requestRender,
          });
          if (!open) {
            gsap.to(state, {
              tiltX: 0,
              tiltY: 0,
              duration: 0.42,
              overwrite: "auto",
              onUpdate: requestRender,
            });
          }
        },
        tilt(nx: number, ny: number) {
          if (propsRef.current.reducedMotion) return;
          gsap.to(state, {
            tiltX: -ny * 0.045,
            tiltY: nx * 0.055,
            duration: 0.5,
            ease: "power2.out",
            overwrite: "auto",
            onUpdate: requestRender,
          });
        },
      };

      stageRef.current.setVisible(propsRef.current.isVisible);
      if (propsRef.current.isOpen) {
        stageRef.current.setOpen(true);
      }

      return () => {
        disposed = true;
        stageRef.current = null;
        if (raf) cancelAnimationFrame(raf);
        ro.disconnect();
        gsap.killTweensOf(state);
        renderer.dispose();
        geom.dispose();
        sheetMat.dispose();
        shadowGeom.dispose();
        shadowMat.dispose();
        tex.dispose();
        if (host.contains(el)) host.removeChild(el);
      };
    }, []);

    React.useEffect(() => {
      stageRef.current?.setVisible(isVisible);
    }, [isVisible]);

    React.useEffect(() => {
      stageRef.current?.setOpen(isOpen);
    }, [isOpen]);

    return <div ref={hostRef} aria-hidden="true" className={className} />;
}
