"use client";

import * as React from "react";
import * as THREE from "three";
import {
  createCrumpleFieldParams,
  getBakedCardTextureUrl,
  getPaperBaseCanvases,
} from "@/lib/paper-texture";

const SHEET_ASPECT = 348 / 318;

export interface PaperStageRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface CrumpledPaperStageHandle {
  unfoldTo: (
    rect: PaperStageRect,
    onProgress?: (t: number) => void,
    onSettled?: () => void
  ) => void;
  crumpleFrom: (
    rect: PaperStageRect,
    onProgress?: (t: number) => void,
    onSettled?: () => void
  ) => void;
  resetBall: () => void;
}

export interface CrumpledPaperStageProps {
  isVisible: boolean;
  isDark?: boolean;
  isCardOpen?: boolean;
  reducedMotion?: boolean;
  stageHandleRef?: React.MutableRefObject<CrumpledPaperStageHandle | null>;
  onWebGLStatus?: (ok: boolean) => void;
  className?: string;
}

function computeBallLayout(W: number, H: number) {
  const safeW = Math.max(W, 1);
  const safeH = Math.max(H, 1);
  const compact = safeW < 640;
  const ballSize = compact ? 80 : 68;
  const rightInset = compact ? 20 : 32;
  const ballX = safeW - rightInset - ballSize / 2;
  const ballY = safeH - 24 - ballSize / 2;
  return { ballSize, ballX, ballY };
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

const SEG_X = 64;
const SEG_Y = 80;
const HALF_DIAG = Math.hypot(SHEET_ASPECT / 2, 0.5);
const C0 = 0.55;
const R_BALL = (HALF_DIAG * C0) / (0.95 * Math.PI);
const DEFAULT_SEED = 1013 + 2 * 7919;

const easeOutCubic = (u: number) => 1 - (1 - u) ** 3;
const easeInOutCubic = (u: number) =>
  u < 0.5 ? 4 * u * u * u : 1 - ((-2 * u + 2) ** 3) / 2;

let sharedGeomSeed: number | null = null;
let sharedGeom: THREE.PlaneGeometry | null = null;

function getSharedCrumpledGeometry(seed: number): THREE.PlaneGeometry {
  if (sharedGeom && sharedGeomSeed === seed) {
    return sharedGeom;
  }
  sharedGeom = crumpleGeometry(seed);
  sharedGeomSeed = seed;
  return sharedGeom;
}

/** 提前在空闲帧预热 3D 纸团几何体与当前主题纹理，避免滚入 #skills 时突发阻塞 */
export function prewarmCrumpledPaper(isDark: boolean) {
  if (typeof document === "undefined") return;
  getPaperBaseCanvases(DEFAULT_SEED);
  getBakedCardTextureUrl(isDark ? "dark" : "light", DEFAULT_SEED);
  getSharedCrumpledGeometry(DEFAULT_SEED);
}

function crumpleGeometry(seed: number) {
  const g = new THREE.PlaneGeometry(SHEET_ASPECT, 1, SEG_X, SEG_Y);
  const pos = g.attributes.position;
  const n = pos.count;
  const { folds, ridges, nextRand: r } = createCrumpleFieldParams(seed, SHEET_ASPECT);
  const hx = SHEET_ASPECT / 2;
  const hy = 0.5;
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
  aw = mix(aw, 0.016, relax);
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
uniform sampler2D uMapLight;
uniform sampler2D uMapDark;
uniform vec3 uBackLight;
uniform vec3 uBackDark;
uniform float uAlpha;
uniform float uGloss;
uniform float uDark;
uniform vec3 uCam;
varying vec2 vUv;
varying vec3 vWorld;
varying float vBallness;
varying float vCrease;
void main() {
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  vec3 V = normalize(uCam - vWorld);
  if (dot(n, V) < 0.0) n = -n;
  vec3 tex = mix(texture2D(uMapLight, vUv).rgb, texture2D(uMapDark, vUv).rgb, uDark);
  vec3 backCol = mix(uBackLight, uBackDark, uDark);
  vec3 base = gl_FrontFacing ? tex : mix(backCol, tex, 0.16);
  vec3 L = normalize(vec3(-0.38, 0.5, 0.78));
  float ndl = dot(n, L);
  float diff = clamp((ndl + 0.18) / 1.18, 0.0, 1.0);
  float hemi = 0.5 + 0.5 * n.y;
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(n, H), 0.0), 42.0) * mix(0.0, uGloss, vBallness) * mix(1.0, 0.34, uDark);
  float aoSheet = 0.93 + 0.07 * smoothstep(-0.8, 0.5, vCrease);
  float aoBall = mix(0.84, 0.72, uDark) + mix(0.16, 0.28, uDark) * smoothstep(-0.8, 0.5, vCrease);
  float ao = mix(aoSheet, aoBall, vBallness);
  float rim = mix(1.0, 0.9 + 0.1 * clamp(dot(n, V), 0.0, 1.0), vBallness);
  float baseLit = 0.58 + 0.48 * diff + 0.04 * hemi;
  float darkBallLit = 0.54 + 0.54 * diff + 0.06 * hemi;
  float lit = mix(baseLit, mix(baseLit, darkBallLit, vBallness), uDark);
  float shadeFactor = lit * ao * rim * mix(1.0, mix(1.015, 1.0, vBallness), uDark);
  vec3 shadedBase = base * shadeFactor;
  vec3 warmKraftShade = pow(max(base, vec3(1e-4)), vec3(0.95, 1.04, 1.16)) * shadeFactor * 1.04;
  vec3 litCol = mix(shadedBase, warmKraftShade, uDark * vBallness * (1.0 - smoothstep(0.55, 1.0, shadeFactor)));
  float fresnel = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 2.2);
  vec3 darkRim = vec3(0.92, 0.76, 0.56) * fresnel * 0.16 * vBallness * uDark;
  vec3 col = litCol + spec + darkRim;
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
 * 全屏 WebGL 3D 纸张舞台（方案 A）：
 * 静止时渲染右下角 3D 纸团；展开时从纸团物理展平飞抵实测 DOM 卡片矩形后交接并隐藏，关闭时由卡片矩形揉搓回纸团。
 */
export function CrumpledPaperStage({
  isVisible,
  isDark = false,
  isCardOpen = false,
  reducedMotion = false,
  stageHandleRef,
  onWebGLStatus,
  className,
}: CrumpledPaperStageProps) {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const onWebGLStatusRef = React.useRef(onWebGLStatus);
  const stageRef = React.useRef<{
    setVisible: (v: boolean) => void;
    setDark: (dark: boolean) => void;
    unfoldTo: (
      rect: PaperStageRect,
      onProgress?: (t: number) => void,
      onSettled?: () => void
    ) => void;
    crumpleFrom: (
      rect: PaperStageRect,
      onProgress?: (t: number) => void,
      onSettled?: () => void
    ) => void;
    resetBall: () => void;
  } | null>(null);
  const propsRef = React.useRef({ isVisible, isDark, isCardOpen, reducedMotion });

  React.useEffect(() => {
    onWebGLStatusRef.current = onWebGLStatus;
  }, [onWebGLStatus]);

  React.useEffect(() => {
    propsRef.current = { isVisible, isDark, isCardOpen, reducedMotion };
  }, [isVisible, isDark, isCardOpen, reducedMotion]);

  React.useEffect(() => {
    if (!stageHandleRef) return;
    stageHandleRef.current = {
      unfoldTo(rect, onProgress, onSettled) {
        stageRef.current?.unfoldTo(rect, onProgress, onSettled);
      },
      crumpleFrom(rect, onProgress, onSettled) {
        stageRef.current?.crumpleFrom(rect, onProgress, onSettled);
      },
      resetBall() {
        stageRef.current?.resetBall();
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
        });
      } catch {
        onWebGLStatusRef.current?.(false);
        return;
      }

      onWebGLStatusRef.current?.(true);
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

      const seed = DEFAULT_SEED;
      const r = mulberry(seed + 5);
      const sharedBase = getPaperBaseCanvases(seed);

      const texLight = new THREE.CanvasTexture(sharedBase.lightCanvas);
      texLight.colorSpace = THREE.NoColorSpace;
      texLight.anisotropy = aniso;
      texLight.generateMipmaps = true;
      texLight.minFilter = THREE.LinearMipmapLinearFilter;

      const texDark = new THREE.CanvasTexture(sharedBase.darkCanvas);
      texDark.colorSpace = THREE.NoColorSpace;
      texDark.anisotropy = aniso;
      texDark.generateMipmaps = true;
      texDark.minFilter = THREE.LinearMipmapLinearFilter;

      const geom = getSharedCrumpledGeometry(seed);
      const sheetUniforms = {
        uT: { value: 0 },
        uK: { value: 1 / R_BALL },
        uRB: { value: R_BALL },
        uSquash: { value: new THREE.Vector2(0.96 + r() * 0.08, 1.04 + r() * 0.12) },
        uMapLight: { value: texLight as THREE.Texture },
        uMapDark: { value: texDark as THREE.Texture },
        uBackLight: { value: new THREE.Color("#ece6d8") },
        uBackDark: { value: new THREE.Color("#a8845e") },
        uAlpha: { value: 1 },
        uGloss: { value: 0.24 },
        uDark: { value: propsRef.current.isDark ? 1 : 0 },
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

      const initW = Math.max(host.clientWidth || window.innerWidth, 1);
      const initH = Math.max(host.clientHeight || window.innerHeight, 1);
      let W = 0;
      let H = 0;
      let ball = computeBallLayout(initW, initH);
      let targetRect: PaperStageRect = {
        left: initW - 368,
        top: initH - 340,
        width: 348,
        height: 318,
      };

      const initiallyOpen = Boolean(propsRef.current.isCardOpen);
      const state = {
        t: 0,
        rollPos:
          initiallyOpen || (propsRef.current.reducedMotion && propsRef.current.isVisible)
            ? 0
            : 1.02,
        rollVel: 0,
        targetVisible: propsRef.current.isVisible,
        launchRollPos: 0,
        opacity: propsRef.current.reducedMotion ? (propsRef.current.isVisible ? 1 : 0) : 1,
        hiddenWhileOpen: initiallyOpen,
      };

      interface ScalarTween {
        from: number;
        to: number;
        start: number;
        duration: number;
        ease: (u: number) => number;
        onUpdate?: (val: number) => void;
        onComplete?: () => void;
      }

      let hideRaf = 0;
      let frameRaf = 0;
      let lastPhysicsTime = 0;
      let rollActive = false;
      let tTween: ScalarTween | null = null;
      let opacityTween: ScalarTween | null = null;

      const cancelPendingHide = () => {
        if (hideRaf) {
          cancelAnimationFrame(hideRaf);
          hideRaf = 0;
        }
      };

      const stopLoop = () => {
        rollActive = false;
        tTween = null;
        opacityTween = null;
        if (frameRaf) {
          cancelAnimationFrame(frameRaf);
          frameRaf = 0;
        }
      };

      const drawFrame = () => {
        if (disposed) return;

        if (state.hiddenWhileOpen) {
          renderer.clear();
          return;
        }

        const e = state.t;
        const activeRoll = state.t > 0 ? state.launchRollPos : state.rollPos;
        const targetW = Math.max(targetRect.width, 1);
        const targetH = Math.max(targetRect.height, 1);
        const openX = targetRect.left + targetW / 2;
        const openY = targetRect.top + targetH / 2;

        const rightInset = W < 640 ? 20 : 32;
        const offscreenDx = rightInset + ball.ballSize * 1.38;
        const dx = activeRoll * offscreenDx;
        const rollRadius = ball.ballSize * 0.44;
        const thetaZ = -dx / rollRadius;

        const tumbleEnv = Math.min(1, Math.abs(activeRoll) * 2.4) * (1 - e);
        const speedEnv = Math.min(1, Math.abs(state.rollVel) / 2.2) * (1 - e);
        const hop = Math.abs(Math.sin(thetaZ * 1.5)) * speedEnv * 3.2;

        const ballScale = ball.ballSize / (2 * R_BALL * 1.12);
        const grow = Math.min(1, Math.max(0, (e - 0.05) / 0.95));
        const smoothGrow = 1 - Math.pow(1 - grow, 2.1);
        const sx = ballScale + (targetW / SHEET_ASPECT - ballScale) * smoothGrow;
        const sy = ballScale + (targetH - ballScale) * smoothGrow;
        const sz = ballScale + (targetH - ballScale) * smoothGrow;

        const lift = Math.sin(Math.PI * e) * 0.11 * targetH;
        const baseX = ball.ballX + dx;
        const baseY = ball.ballY - hop;
        const groundY = ball.ballY + (openY - ball.ballY) * e;
        const cx = baseX + (openX - baseX) * e;
        const cy = baseY + (openY - baseY) * e;

        mesh.position.set(cx - W / 2, H / 2 - cy, lift);
        mesh.scale.set(sx, sy, sz);
        mesh.rotation.set(
          (BASE_ROT.rx + Math.sin(thetaZ * 0.75) * 0.24 * tumbleEnv) * (1 - e) +
            Math.sin(Math.PI * e) * 0.18,
          (BASE_ROT.ry + (1 - Math.cos(thetaZ * 0.5)) * 0.2 * tumbleEnv) * (1 - e),
          (BASE_ROT.rz + thetaZ) * (1 - e)
        );

        const edgeFade = propsRef.current.reducedMotion
          ? 1
          : 1 - Math.max(0, Math.min(1, (activeRoll - 0.96) / 0.06));
        const visibleAlpha = state.opacity * edgeFade;

        sheetUniforms.uT.value = e;
        sheetUniforms.uAlpha.value = visibleAlpha;
        sheetUniforms.uCam.value.copy(camera.position);

        const isShown = visibleAlpha > 0.005;
        const D = ball.ballSize;
        const k = e * e * (3 - 2 * e);
        const kr = Math.max(0, (e - 0.55) / 0.45) ** 2;
        const hw = D * 0.4 + (targetW / 2 - D * 0.4) * k;
        const hh = D * 0.42 + (targetH / 2 - D * 0.42) * k;
        const air = lift / Math.max(targetH, 1) + hop * 0.006 * (1 - e);

        shadowUniforms.uHalf.value.set(hw, hh);
        shadowUniforms.uRad.value = Math.min(hw, hh) * (1 - kr) + 4 * kr;
        shadowUniforms.uC.value.set(
          D * 0.05 + (2 - D * 0.05) * k + air * 36,
          -(D * 0.08 + (5 - D * 0.08) * k) - air * 44,
          D * 0.1 + (4 - D * 0.1) * k + air * 52,
          (0.42 - 0.16 * k) * visibleAlpha * Math.max(0.75, 1 - hop * 0.04)
        );
        shadowUniforms.uA.value.set(
          D * 0.12 + (8 - D * 0.12) * k + air * 60,
          -(D * 0.18 + (16 - D * 0.18) * k) - air * 78,
          D * 0.34 + (32 - D * 0.34) * k + air * 100,
          (0.24 - 0.04 * k) * visibleAlpha
        );
        const ext = Math.max(hw, hh) * 2 + 400;
        shadowUniforms.uSize.value.set(ext, ext);
        shadowUniforms.uAlpha.value = isShown ? 1 : 0;
        shadow.position.set(mesh.position.x, H / 2 - groundY, 0);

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

      const stepFrame = (now: number) => {
        frameRaf = 0;
        if (disposed) return;

        if (rollActive) {
          const dt = Math.min(0.032, Math.max(0.001, (now - lastPhysicsTime) / 1000));
          lastPhysicsTime = now;
          const subDt = dt * 0.5;

          for (let step = 0; step < 2; step++) {
            if (state.targetVisible) {
              const acc = -48 * state.rollPos - 10.8 * state.rollVel;
              state.rollVel += acc * subDt;
              state.rollPos += state.rollVel * subDt;
            } else {
              const acc = 9.2 + Math.max(0, state.rollPos) * 15.5 - state.rollVel * 1.1;
              state.rollVel += acc * subDt;
              state.rollPos += state.rollVel * subDt;
            }
          }

          if (
            state.targetVisible &&
            Math.abs(state.rollPos) < 0.0006 &&
            Math.abs(state.rollVel) < 0.002
          ) {
            state.rollPos = 0;
            state.rollVel = 0;
            rollActive = false;
          } else if (!state.targetVisible && state.rollPos >= 1.02) {
            state.rollPos = 1.02;
            state.rollVel = 0;
            rollActive = false;
          }
        }

        let completedTTween: ScalarTween | null = null;
        if (tTween) {
          const u = Math.min(1, Math.max(0, (now - tTween.start) / tTween.duration));
          state.t = tTween.from + (tTween.to - tTween.from) * tTween.ease(u);
          tTween.onUpdate?.(state.t);
          if (u >= 1) {
            completedTTween = tTween;
            tTween = null;
          }
        }

        let completedOpacityTween: ScalarTween | null = null;
        if (opacityTween) {
          const u = Math.min(1, Math.max(0, (now - opacityTween.start) / opacityTween.duration));
          state.opacity = opacityTween.from + (opacityTween.to - opacityTween.from) * opacityTween.ease(u);
          if (u >= 1) {
            completedOpacityTween = opacityTween;
            opacityTween = null;
          }
        }

        drawFrame();
        completedTTween?.onComplete?.();
        completedOpacityTween?.onComplete?.();

        if (!disposed && (rollActive || tTween || opacityTween)) {
          frameRaf = requestAnimationFrame(stepFrame);
        }
      };

      const scheduleFrame = () => {
        if (disposed || frameRaf) return;
        lastPhysicsTime = performance.now();
        frameRaf = requestAnimationFrame(stepFrame);
      };

      const syncHostMetrics = (force = false) => {
        const w = host.clientWidth || window.innerWidth;
        const h = host.clientHeight || window.innerHeight;
        if (w > 0 && h > 0 && (force || w !== W || h !== H)) {
          W = w;
          H = h;
          ball = computeBallLayout(w, h);
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.position.set(0, 0, h / 2 / Math.tan(THREE.MathUtils.degToRad(12)));
          camera.near = 10;
          camera.far = camera.position.z * 4;
          camera.updateProjectionMatrix();
        }
      };

      const toHostLocalRect = (rect: PaperStageRect): PaperStageRect => {
        const hostRect = host.getBoundingClientRect();
        return {
          left: rect.left - hostRect.left,
          top: rect.top - hostRect.top,
          width: rect.width,
          height: rect.height,
        };
      };

      const onResize = () => {
        if (!host || disposed) return;
        syncHostMetrics();
        drawFrame();
      };

      syncHostMetrics(true);
      drawFrame();
      const ro = new ResizeObserver(onResize);
      ro.observe(host);

      stageRef.current = {
        setDark(dark: boolean) {
          sheetUniforms.uDark.value = dark ? 1 : 0;
          if (!state.hiddenWhileOpen) drawFrame();
        },
        setVisible(visible: boolean) {
          state.targetVisible = visible;
          const reduced = propsRef.current.reducedMotion;
          if (reduced) {
            rollActive = false;
            state.rollPos = 0;
            state.rollVel = 0;
            opacityTween = {
              from: state.opacity,
              to: visible ? 1 : 0,
              start: performance.now(),
              duration: 180,
              ease: easeOutCubic,
            };
            scheduleFrame();
            return;
          }
          opacityTween = null;
          state.opacity = 1;
          if (visible && state.rollPos > 0.85 && state.rollVel >= -0.2) {
            state.rollVel = -2.35;
          }
          rollActive = true;
          scheduleFrame();
        },
        unfoldTo(
          rect: PaperStageRect,
          onProgress?: (t: number) => void,
          onSettled?: () => void
        ) {
          cancelPendingHide();
          rollActive = false;
          syncHostMetrics();
          state.launchRollPos = state.rollPos;
          targetRect = toHostLocalRect(rect);
          state.hiddenWhileOpen = false;
          const from = state.t;
          tTween = {
            from,
            to: 1,
            start: performance.now(),
            duration: Math.max(120, (1 - from) * 620),
            ease: easeOutCubic,
            onUpdate: (val) => onProgress?.(val),
            onComplete: () => {
              onProgress?.(1);
              state.rollPos = 0;
              state.rollVel = 0;
              state.launchRollPos = 0;
              onSettled?.();
              // 等待顶层 CSS 卡片完成合成上屏后再隐藏 WebGL 展平帧，避免一帧空档
              hideRaf = requestAnimationFrame(() => {
                hideRaf = 0;
                if (disposed || state.t < 0.999) return;
                state.hiddenWhileOpen = true;
                drawFrame();
              });
            },
          };
          scheduleFrame();
        },
        crumpleFrom(
          rect: PaperStageRect,
          onProgress?: (t: number) => void,
          onSettled?: () => void
        ) {
          cancelPendingHide();
          rollActive = false;
          syncHostMetrics();
          targetRect = toHostLocalRect(rect);
          state.launchRollPos = 0;
          state.rollPos = 0;
          state.rollVel = 0;
          const startT = state.hiddenWhileOpen ? 1 : state.t;
          state.hiddenWhileOpen = false;
          state.t = startT;
          drawFrame();
          onProgress?.(startT);
          tTween = {
            from: startT,
            to: 0,
            start: performance.now(),
            duration: Math.max(120, startT * 580),
            ease: easeInOutCubic,
            onUpdate: (val) => onProgress?.(val),
            onComplete: () => {
              onProgress?.(0);
              onSettled?.();
            },
          };
          scheduleFrame();
        },
        resetBall() {
          cancelPendingHide();
          tTween = null;
          state.hiddenWhileOpen = false;
          state.t = 0;
          state.launchRollPos = 0;
          scheduleFrame();
        },
      };

      if (initiallyOpen) {
        drawFrame();
      } else {
        stageRef.current.setVisible(propsRef.current.isVisible);
      }

      return () => {
        disposed = true;
        stageRef.current = null;
        cancelPendingHide();
        stopLoop();
        ro.disconnect();
        renderer.dispose();
        sheetMat.dispose();
        shadowGeom.dispose();
        shadowMat.dispose();
        texLight.dispose();
        texDark.dispose();
        if (host.contains(el)) host.removeChild(el);
      };
    }, []);

    React.useLayoutEffect(() => {
      stageRef.current?.setDark(isDark);
    }, [isDark]);

    React.useEffect(() => {
      stageRef.current?.setVisible(isVisible);
    }, [isVisible]);

    return <div ref={hostRef} aria-hidden="true" className={className} />;
}
