"use client"

import * as React from "react"
import * as THREE from "three"

interface TypedSheetConfig {
  paper?: string
  letterhead: string
  tagline?: string
  date?: string
  greeting?: string
  body: string[]
  closing?: string
  signature?: string
  signer?: string
  stamp?: { text: string; date?: string; color?: string }
}

const DEFAULT_TYPED_SHEET: TypedSheetConfig = {
  letterhead: "Atelier Nord",
  tagline: "Paper & Print",
  date: "12 October",
  greeting: "Dear Sam,",
  body: [
    "Thank you for the drawings. They arrived a little creased, and I liked them more for it — paper keeps a record of where it has been.",
    "The new prints are drying on the line. I have set one aside for you; it has a small fold in one corner I could not bring myself to press out.",
  ],
  closing: "Warmly,",
  signature: "Elin",
  signer: "Elin Voss",
  stamp: { text: "Received", date: "14 Oct" },
}

const ASPECT = 0.8
const CW = 1120
const CH = 1400

function mulberry(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

let grainTile: HTMLCanvasElement | null = null
function grain() {
  if (grainTile) return grainTile
  const c = document.createElement("canvas")
  c.width = c.height = 256
  const g = c.getContext("2d")!
  const img = g.createImageData(256, 256)
  const r = mulberry(11)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (r() - 0.5) * 90
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v
    img.data[i + 3] = 255
  }
  g.putImageData(img, 0, 0)
  grainTile = c
  return c
}

function paperBase(ctx: CanvasRenderingContext2D, color: string, seed: number, fibre = 1) {
  const r = mulberry(seed)
  ctx.fillStyle = color
  ctx.fillRect(0, 0, CW, CH)

  const blot = document.createElement("canvas")
  blot.width = 14
  blot.height = 18
  const b = blot.getContext("2d")!
  for (let y = 0; y < 18; y++) {
    for (let x = 0; x < 14; x++) {
      const v = Math.round(110 + r() * 60)
      b.fillStyle = `rgb(${v},${v - 6},${v - 16})`
      b.fillRect(x, y, 1, 1)
    }
  }
  ctx.save()
  ctx.globalAlpha = 0.07 * fibre
  ctx.globalCompositeOperation = "multiply"
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(blot, 0, 0, CW, CH)
  ctx.restore()

  ctx.save()
  ctx.globalAlpha = 0.07
  ctx.globalCompositeOperation = "overlay"
  ctx.fillStyle = ctx.createPattern(grain(), "repeat")!
  ctx.fillRect(0, 0, CW, CH)
  ctx.restore()

  ctx.save()
  ctx.lineCap = "round"
  for (let i = 0; i < 520 * fibre; i++) {
    const x = r() * CW
    const y = r() * CH
    const a = r() * Math.PI * 2
    const l = 6 + r() * 26
    ctx.strokeStyle =
      r() < 0.5
        ? `rgba(120,100,70,${0.05 + r() * 0.06})`
        : `rgba(255,255,255,${0.12 + r() * 0.12})`
    ctx.lineWidth = 0.6 + r() * 0.8
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(
      x + Math.cos(a + 0.6) * l * 0.5,
      y + Math.sin(a + 0.6) * l * 0.5,
      x + Math.cos(a) * l,
      y + Math.sin(a) * l
    )
    ctx.stroke()
  }
  ctx.restore()

  const edge = (x0: number, y0: number, x1: number, y1: number, rx: number, ry: number, rw: number, rh: number) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1)
    g.addColorStop(0, "rgba(110,90,60,0.10)")
    g.addColorStop(1, "rgba(110,90,60,0)")
    ctx.fillStyle = g
    ctx.fillRect(rx, ry, rw, rh)
  }
  edge(0, 0, 26, 0, 0, 0, 26, CH)
  edge(CW, 0, CW - 26, 0, CW - 26, 0, 26, CH)
  edge(0, 0, 0, 26, 0, 0, CW, 26)
  edge(0, CH, 0, CH - 26, 0, CH - 26, CW, 26)
}

function handLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  ink: string,
  r: () => number
) {
  ctx.save()
  ctx.fillStyle = ink
  ctx.shadowColor = ink
  ctx.shadowBlur = size * 0.03
  ctx.translate(x, y)
  ctx.rotate((r() - 0.5) * 0.012)
  let cx = 0
  const space = ctx.measureText(" ").width
  for (const w of text.split(" ")) {
    ctx.globalAlpha = 0.82 + r() * 0.16
    ctx.fillText(w, cx, (r() - 0.5) * size * 0.06)
    cx += ctx.measureText(w).width + space * (0.85 + r() * 0.3)
  }
  ctx.restore()
}

function typeLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  ink: string,
  r: () => number
) {
  ctx.save()
  ctx.fillStyle = ink
  ctx.shadowColor = ink
  ctx.shadowBlur = size * 0.035
  let curX = x
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    const w = ctx.measureText(ch).width
    if (ch === " ") {
      curX += w
      continue
    }
    const px = curX + (r() - 0.5) * size * 0.03
    const py = y + (r() - 0.5) * size * 0.05
    ctx.globalAlpha = 0.66 + r() * 0.3
    ctx.fillText(ch, px, py)
    if (r() < 0.06) {
      ctx.globalAlpha = 0.22
      ctx.fillText(ch, px + size * 0.025, py)
    }
    curX += w
  }
  ctx.restore()
}

function typeWrap(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const lines: string[] = []
  let line = ""
  for (const ch of text) {
    if (ch === "\n") {
      lines.push(line)
      line = ""
      continue
    }
    const next = line + ch
    if (ctx.measureText(next).width > maxW && line) {
      lines.push(line)
      line = ch
    } else {
      line = next
    }
  }
  if (line) lines.push(line)
  return lines
}

function spaced(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, tracking: number) {
  const chars = [...text]
  const widths = chars.map((c) => ctx.measureText(c).width)
  const total = widths.reduce((a, b) => a + b, 0) + tracking * (chars.length - 1)
  let x = cx - total / 2
  chars.forEach((c, i) => {
    ctx.fillText(c, x, y)
    x += widths[i] + tracking
  })
}

function stampCanvas(stamp: { text: string; date?: string; color?: string }, seed: number) {
  const W = 430
  const H = 220
  const c = document.createElement("canvas")
  c.width = W
  c.height = H
  const g = c.getContext("2d")!
  const col = stamp.color ?? "#c3343c"
  g.strokeStyle = col
  g.fillStyle = col
  const rr = (x: number, y: number, w: number, h: number, rad: number) => {
    g.beginPath()
    g.roundRect(x, y, w, h, rad)
    g.stroke()
  }
  g.lineWidth = 7
  rr(10, 14, W - 20, H - 28, 14)
  g.lineWidth = 2.5
  rr(24, 28, W - 48, H - 56, 8)
  const label = stamp.text.toUpperCase()
  let size = 64
  g.font = `bold ${size}px ui-monospace, monospace`
  while (g.measureText(label).width + label.length * size * 0.14 > W - 90 && size > 24) {
    size -= 2
    g.font = `bold ${size}px ui-monospace, monospace`
  }
  g.textBaseline = "middle"
  g.lineWidth = 1.6
  const y0 = stamp.date ? H * 0.42 : H / 2
  spaced(g, label, W / 2, y0, size * 0.14)
  if (stamp.date) {
    g.font = "bold 36px ui-monospace, monospace"
    spaced(g, stamp.date.toUpperCase(), W / 2, H * 0.7, 6)
  }
  const r = mulberry(seed)
  g.globalCompositeOperation = "destination-out"
  for (let i = 0; i < 1500; i++) {
    g.globalAlpha = 0.25 + r() * 0.75
    g.beginPath()
    g.arc(r() * W, r() * H, 0.4 + r() * r() * 3.2, 0, Math.PI * 2)
    g.fill()
  }
  g.lineCap = "round"
  for (let i = 0; i < 14; i++) {
    g.globalAlpha = 0.2 + r() * 0.3
    g.lineWidth = 1 + r() * 2.5
    const y = r() * H
    g.beginPath()
    g.moveTo(r() * W * 0.3, y)
    g.lineTo(W * (0.5 + r() * 0.5), y + (r() - 0.5) * 10)
    g.stroke()
  }
  const fade = g.createLinearGradient(0, 0, W, H)
  fade.addColorStop(0, "rgba(0,0,0,0)")
  fade.addColorStop(1, "rgba(0,0,0,0.42)")
  g.globalAlpha = 1
  g.fillStyle = fade
  g.fillRect(0, 0, W, H)
  return c
}

function paintTyped(ctx: CanvasRenderingContext2D, s: TypedSheetConfig, seed: number) {
  paperBase(ctx, s.paper ?? "#f4f1e9", seed, 0.8)
  const r = mulberry(seed * 3 + 9)
  const ink = "#24252b"
  ctx.textBaseline = "alphabetic"
  ctx.fillStyle = "#2a2a2e"
  let lh = 66
  ctx.font = `${lh}px Georgia, 'Noto Serif SC', 'Songti SC', serif`
  while ([...s.letterhead].length * lh * 0.95 > CW - 200 && lh > 30) {
    lh -= 2
    ctx.font = `${lh}px Georgia, 'Noto Serif SC', 'Songti SC', serif`
  }
  spaced(ctx, s.letterhead.toUpperCase(), CW / 2, 170, lh * 0.34)
  if (s.tagline) {
    ctx.fillStyle = "#6f6a61"
    ctx.font = "30px Georgia, 'Noto Serif SC', 'Songti SC', serif"
    spaced(ctx, s.tagline, CW / 2, 222, 3)
  }
  ctx.fillStyle = "#b8b0a2"
  ctx.fillRect(CW / 2 - 70, 250, 140, 2)

  const left = 132
  const right = CW - 120
  let size = 31
  for (let pass = 0; pass < 10; pass++) {
    ctx.font = `${size}px ui-monospace, 'PingFang SC', monospace`
    let h = 430
    for (const p of s.body) h += typeWrap(ctx, p, right - left).length * size * 1.62 + size * 0.9
    h += size * 9
    if (h < CH - 60) break
    size *= 0.93
  }
  const tl = size * 1.62
  ctx.font = `${size}px ui-monospace, 'PingFang SC', monospace`
  if (s.date) {
    const w = ctx.measureText("M").width * s.date.length
    typeLine(ctx, s.date, right - w, 345, size, ink, r)
  }
  let y = 440
  if (s.greeting) {
    typeLine(ctx, s.greeting, left, y, size, ink, r)
    y += tl * 1.5
  }
  for (const p of s.body) {
    for (const line of typeWrap(ctx, p, right - left)) {
      typeLine(ctx, line, left, y, size, ink, r)
      y += tl
    }
    y += size * 0.9
  }
  if (s.closing) {
    typeLine(ctx, s.closing, left, y, size, ink, r)
    y += tl
  }
  const sigY = y + size * 1.9
  if (s.signature) {
    ctx.font = `${size * 3.1}px cursive`
    handLine(ctx, s.signature, left + 6, sigY, size * 3.1, "#2b4a8f", r)
  }
  if (s.signer) {
    ctx.font = `${size}px ui-monospace, monospace`
    typeLine(ctx, s.signer, left, sigY + size * 1.5, size, ink, r)
  }
  if (s.stamp) {
    const st = stampCanvas(s.stamp, seed)
    ctx.save()
    ctx.translate(CW - 300, Math.min(sigY - size * 0.4, CH - 170))
    ctx.rotate(-0.12)
    ctx.globalAlpha = 0.86
    ctx.globalCompositeOperation = "multiply"
    ctx.drawImage(st, -st.width * 0.5, -st.height * 0.5, st.width * 0.95, st.height * 0.95)
    ctx.restore()
  }
}

const SEG_X = 88
const SEG_Y = 110
const HALF_DIAG = Math.hypot(ASPECT / 2, 0.5)
const C0 = 0.55
const R_BALL = (HALF_DIAG * C0) / (0.95 * Math.PI)

function crumpleGeometry(seed: number) {
  const g = new THREE.PlaneGeometry(ASPECT, 1, SEG_X, SEG_Y)
  const pos = g.attributes.position
  const n = pos.count
  const r = mulberry(seed)
  const hx = ASPECT / 2
  const hy = 0.5

  const folds = Array.from({ length: 22 }, () => {
    const a = r() * Math.PI * 2
    return { nx: Math.cos(a), ny: Math.sin(a), c: (r() - 0.5) * 0.9, amp: (r() * 2 - 1) * (0.4 + r() * 0.6) }
  })
  const ridges = Array.from({ length: 170 }, () => {
    const a = r() * Math.PI * 2
    return {
      px: (r() - 0.5) * ASPECT * 1.1,
      py: (r() - 0.5) * 1.1,
      nx: Math.cos(a),
      ny: Math.sin(a),
      w: 0.024 + r() * 0.04,
      len: 0.06 + r() * 0.28,
      amp: r() * 2 - 1,
    }
  })
  const planes = (count: number, spread: number) =>
    Array.from({ length: count }, () => {
      const z = r() * 2 - 1
      const a = r() * Math.PI * 2
      const s = Math.sqrt(1 - z * z)
      return { x: s * Math.cos(a), y: s * Math.sin(a), z, c: (r() - 0.5) * spread, amp: r() * 2 - 1 }
    })
  const facetSets = [planes(10, 1.2), planes(60, 1.6), planes(170, 1.9)]

  const dir = new Float32Array(n * 2)
  const qBall = new Float32Array(n * 2)
  const layer = new Float32Array(n)
  const fold = new Float32Array(n)
  const crink = new Float32Array(n)
  const ball = new Float32Array(n)
  const ballSets = facetSets.map(() => new Float32Array(n))
  const delay = new Float32Array(n)
  const jit = new Float32Array(n * 2)

  for (let i = 0; i < n; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const L = Math.hypot(x, y)
    dir[i * 2] = L > 1e-6 ? x / L : 1
    dir[i * 2 + 1] = L > 1e-6 ? y / L : 0

    const a = x / hx
    const b = y / hy
    let rd = 0
    let phi = 0
    if (a * a > b * b) {
      rd = a
      phi = (Math.PI / 4) * (b / a)
    } else if (b !== 0) {
      rd = b
      phi = Math.PI / 2 - (Math.PI / 4) * (a / b)
    }
    qBall[i * 2] = rd * Math.cos(phi)
    qBall[i * 2 + 1] = rd * Math.sin(phi)
    delay[i] = Math.abs(rd)

    let f = 0
    for (const k of folds) f += k.amp * Math.abs(x * k.nx + y * k.ny - k.c)
    fold[i] = f
    let c = 0
    for (const k of ridges) {
      const d = (x - k.px) * k.nx + (y - k.py) * k.ny
      const al = (x - k.px) * -k.ny + (y - k.py) * k.nx
      const win = 1 - (al / k.len) ** 2
      if (win > 0) c += k.amp * Math.max(0, 1 - Math.abs(d) / k.w) * win
    }
    crink[i] = c
  }

  const tri = (v: number) => 1 - 4 * Math.abs((((v + 0.25) % 1) + 1) % 1 - 0.5)
  const saw = (v: number) => {
    const f = ((v % 1) + 1) % 1
    return f < 0.8 ? -1 + (f / 0.8) * 2 : 1 - ((f - 0.8) / 0.2) * 2
  }
  const pleats = Array.from({ length: 22 }, () => {
    const a = r() * Math.PI * 2
    const lam = 0.045 + r() * 0.16
    const turn = (r() - 0.5) * 1.0
    return {
      mx: Math.cos(a),
      my: Math.sin(a),
      nx: Math.cos(a + turn),
      ny: Math.sin(a + turn),
      lam,
      amp: lam * (0.04 + r() * 0.05),
      ph: r(),
    }
  })
  const surf = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) {
    const qx0 = qBall[i * 2]
    const qy0 = qBall[i * 2 + 1]
    surf[i * 2] = qx0
    surf[i * 2 + 1] = qy0
    let wx = 0
    let wy = 0
    let h = 0
    for (const k of pleats) {
      const v = (qx0 * k.mx + qy0 * k.my) / k.lam + k.ph
      const t = saw(v)
      wx += k.amp * k.nx * t
      wy += k.amp * k.ny * t
      h += (k.amp / k.lam) * tri(v + 0.25)
    }
    qBall[i * 2] = qx0 + wx
    qBall[i * 2 + 1] = qy0 + wy
    layer[i] = h
  }
  for (let i = 0; i < n; i++) {
    const qx = surf[i * 2]
    const qy = surf[i * 2 + 1]
    const qd = Math.hypot(qx, qy)
    const th = qd * 0.95 * Math.PI
    const sx = qd > 1e-6 ? (Math.sin(th) * qx) / qd : 0
    const sy = qd > 1e-6 ? (Math.sin(th) * qy) / qd : 0
    const sz = Math.cos(th)
    facetSets.forEach((set, j) => {
      let hb = 0
      for (const k of set) hb += k.amp * Math.abs(sx * k.x + sy * k.y + sz * k.z - k.c)
      ballSets[j][i] = hb
    })
  }
  for (let i = 0; i < n * 2; i++) qBall[i] *= HALF_DIAG

  const norm = (arr: Float32Array) => {
    let mean = 0
    for (let i = 0; i < n; i++) mean += arr[i]
    mean /= n
    let max = 1e-6
    for (let i = 0; i < n; i++) max = Math.max(max, Math.abs(arr[i] - mean))
    for (let i = 0; i < n; i++) arr[i] = (arr[i] - mean) / max
  }
  norm(fold)
  norm(crink)
  norm(layer)
  ballSets.forEach(norm)
  for (let i = 0; i < n; i++) ball[i] = ballSets[0][i] * 0.8 + ballSets[1][i] * 0.45 + ballSets[2][i] * 0.2
  const crease = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    crease[i] = fold[i] * 0.65 + crink[i] * 0.45
    delay[i] = Math.min(
      1,
      Math.max(0, delay[i] * 0.78 + (0.5 + layer[i] * 0.5) * 0.1 + (0.5 - crease[i] * 0.5) * 0.12)
    )
    jit[i * 2] = dir[i * 2 + 1] * crink[i] + dir[i * 2] * fold[i] * 0.4
    jit[i * 2 + 1] = -dir[i * 2] * crink[i] + dir[i * 2 + 1] * fold[i] * 0.4
  }

  g.setAttribute("aQBall", new THREE.BufferAttribute(qBall, 2))
  g.setAttribute("aLayer", new THREE.BufferAttribute(layer, 1))
  g.setAttribute("aCrease", new THREE.BufferAttribute(crease, 1))
  g.setAttribute("aBall", new THREE.BufferAttribute(ball, 1))
  g.setAttribute("aDelay", new THREE.BufferAttribute(delay, 1))
  g.setAttribute("aJit", new THREE.BufferAttribute(jit, 2))
  return g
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
  aw = mix(aw, 0.0055, relax);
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
`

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
  float spec = pow(max(dot(n, H), 0.0), 48.0) * uGloss;
  float ao = mix(1.0, 0.84 + 0.16 * smoothstep(-0.8, 0.5, vCrease), vBallness);
  float rim = mix(1.0, 0.9 + 0.1 * clamp(dot(n, V), 0.0, 1.0), vBallness);
  vec3 col = base * (0.56 + 0.5 * diff + 0.04 * hemi) * ao * rim + spec;
  gl_FragColor = vec4(col, uAlpha);
}
`

/**
 * 独立的 WebGL 3D 折叠纸团画布（按需懒加载，无额外字体与 GSAP 依赖）
 */
export function CrumpledBall3DCanvas({ className }: { className?: string }) {
  const hostRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let disposed = false
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
      })
    } catch {
      return
    }
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setClearColor(0x000000, 0)
    const el = renderer.domElement
    el.style.width = "100%"
    el.style.height = "100%"
    el.style.display = "block"
    el.style.pointerEvents = "none"
    host.appendChild(el)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(24, 1, 10, 2000)
    camera.position.set(0, 0, 430)

    const seed = 1013 + 2 * 7919
    const r = mulberry(seed + 5)

    const canvas = document.createElement("canvas")
    canvas.width = CW
    canvas.height = CH
    paintTyped(canvas.getContext("2d")!, DEFAULT_TYPED_SHEET, seed)

    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.NoColorSpace
    tex.generateMipmaps = true
    tex.minFilter = THREE.LinearMipmapLinearFilter

    const geom = crumpleGeometry(seed)
    const mat = new THREE.ShaderMaterial({
      vertexShader: SHEET_VERT,
      fragmentShader: SHEET_FRAG,
      uniforms: {
        uT: { value: 0 },
        uK: { value: 1 / R_BALL },
        uRB: { value: R_BALL },
        uSquash: { value: new THREE.Vector2(0.96 + r() * 0.08, 1.04 + r() * 0.12) },
        uMap: { value: tex },
        uBack: { value: new THREE.Color("#efe8da") },
        uAlpha: { value: 1 },
        uGloss: { value: 0.32 },
        uCam: { value: camera.position },
      },
      side: THREE.DoubleSide,
      transparent: true,
    })

    const mesh = new THREE.Mesh(geom, mat)
    const ballScale = 145 / (2 * R_BALL * 1.12)
    mesh.scale.setScalar(ballScale)
    mesh.rotation.set(-0.25, 0.48, -0.06)
    scene.add(mesh)

    let raf = 0
    const renderScene = () => {
      if (disposed) return
      renderer.render(scene, camera)
    }

    const onResize = () => {
      if (!host || disposed) return
      const w = host.clientWidth
      const h = host.clientHeight
      if (w > 0 && h > 0) {
        renderer.setSize(w, h, false)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        renderScene()
      }
    }
    onResize()
    raf = requestAnimationFrame(renderScene)
    const ro = new ResizeObserver(onResize)
    ro.observe(host)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      renderer.dispose()
      geom.dispose()
      mat.dispose()
      tex.dispose()
      if (host.contains(el)) host.removeChild(el)
    }
  }, [])

  return <div ref={hostRef} className={className} />
}
