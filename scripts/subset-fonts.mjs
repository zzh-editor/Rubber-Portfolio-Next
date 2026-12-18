import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const SRC_DIR = path.join(rootDir, "src");
const FONTSOURCE_DIR = path.join(rootDir, "node_modules", "@fontsource-variable", "noto-sans-sc");
const FONTSOURCE_CSS = path.join(FONTSOURCE_DIR, "index.css");
const OUT_FONT_DIR = path.join(rootDir, "public", "fonts", "noto-sans-sc");
const MANIFEST_JSON = path.join(OUT_FONT_DIR, "manifest.json");
const OUT_CSS = path.join(rootDir, "src", "app", "fonts.generated.css");

function findPythonWithFontTools() {
  const candidates = [
    process.env.FONTTOOLS_PYTHON,
    "/opt/homebrew/opt/python@3.14/bin/python3.14",
    "/opt/homebrew/bin/python3",
    "python3",
  ].filter(Boolean);

  for (const bin of candidates) {
    try {
      execFileSync(bin, ["-c", "import fontTools, brotli"], { stdio: "ignore" });
      return bin;
    } catch {
      // try next
    }
  }
  return null;
}

function walkSourceFiles(dirPath, out = []) {
  if (!fs.existsSync(dirPath)) return out;
  for (const entry of fs.readdirSync(dirPath)) {
    const full = path.join(dirPath, entry);
    if (fs.statSync(full).isDirectory()) {
      walkSourceFiles(full, out);
    } else if (/\.(ts|tsx|json)$/i.test(entry)) {
      out.push(full);
    }
  }
  return out;
}

function collectUsedCodepoints() {
  const set = new Set();

  // 基础 ASCII 可见字符
  for (let cp = 0x20; cp <= 0x7e; cp++) set.add(cp);
  // 常用中英文标点与站点交互符号
  const extra =
    "、。·ˉˇ¨〃々—～‖…‘’“”〔〕〈〉《》「」『』【】±×÷∶∧∨∑∏∪∩∈∷√⊥∥∠⌒⊙∫∮≡≌≈∽∝≠≮≯≤≥∞∵∴♂♀°′″℃＄¤￠￡‰§№☆★○●◎◇◆□■△▲※→←↑↓↔↕↖↗↘↙";
  for (const ch of extra) set.add(ch.codePointAt(0));

  for (const file of walkSourceFiles(SRC_DIR)) {
    const text = fs.readFileSync(file, "utf8");
    for (const ch of text) {
      const cp = ch.codePointAt(0);
      if (cp !== undefined && cp >= 0x20) set.add(cp);
    }
  }
  return Array.from(set).sort((a, b) => a - b);
}

function parseUnicodeRange(rangeStr) {
  const intervals = [];
  for (const part of rangeStr.split(",")) {
    const clean = part.trim().replace(/^U\+/i, "");
    if (!clean) continue;
    if (clean.includes("-")) {
      const [a, b] = clean.split("-");
      intervals.push([parseInt(a, 16), parseInt(b, 16)]);
    } else if (clean.includes("?")) {
      const min = parseInt(clean.replace(/\?/g, "0"), 16);
      const max = parseInt(clean.replace(/\?/g, "f"), 16);
      intervals.push([min, max]);
    } else {
      const v = parseInt(clean, 16);
      intervals.push([v, v]);
    }
  }
  return intervals;
}

function formatUnicodeRange(codepoints) {
  if (codepoints.length === 0) return "";
  const parts = [];
  let start = codepoints[0];
  let end = codepoints[0];
  for (let i = 1; i < codepoints.length; i++) {
    if (codepoints[i] === end + 1) {
      end = codepoints[i];
    } else {
      parts.push(
        start === end
          ? `U+${start.toString(16)}`
          : `U+${start.toString(16)}-${end.toString(16)}`
      );
      start = end = codepoints[i];
    }
  }
  parts.push(
    start === end ? `U+${start.toString(16)}` : `U+${start.toString(16)}-${end.toString(16)}`
  );
  return parts.join(",");
}

function subsetFonts() {
  const startTime = Date.now();
  const codepoints = collectUsedCodepoints();
  const hash = crypto
    .createHash("sha256")
    .update(codepoints.join(","))
    .update(fs.readFileSync(__filename, "utf8"))
    .digest("hex");

  if (fs.existsSync(MANIFEST_JSON) && fs.existsSync(OUT_CSS)) {
    try {
      const prev = JSON.parse(fs.readFileSync(MANIFEST_JSON, "utf8"));
      const allExist =
        Array.isArray(prev.files) &&
        prev.files.every((f) => fs.existsSync(path.join(OUT_FONT_DIR, f)));
      if (prev.hash === hash && allExist) {
        console.log(`🔤 Font subsets up to date (${prev.files.length} slices, ${prev.totalKB} KB).`);
        return;
      }
    } catch {
      // rebuild
    }
  }

  const pyBin = findPythonWithFontTools();
  if (!pyBin || !fs.existsSync(FONTSOURCE_CSS)) {
    if (fs.existsSync(OUT_CSS) && fs.existsSync(MANIFEST_JSON)) {
      console.log("🔤 Using pre-built committed font subsets (no local fontTools/fontsource).");
      return;
    }
    throw new Error("Cannot subset fonts: missing python fontTools/brotli or @fontsource-variable/noto-sans-sc.");
  }

  const cssRaw = fs.readFileSync(FONTSOURCE_CSS, "utf8");
  const blocks = [...cssRaw.matchAll(/@font-face\s*\{([\s\S]*?)\}/g)];

  const jobs = [];
  for (const match of blocks) {
    const body = match[1];
    const srcMatch = body.match(/url\(\.\/(files\/[^)]+\.woff2)\)/);
    const rangeMatch = body.match(/unicode-range:\s*([^;]+);/);
    if (!srcMatch || !rangeMatch) continue;

    const intervals = parseUnicodeRange(rangeMatch[1]);
    const matched = codepoints.filter((cp) =>
      intervals.some(([lo, hi]) => cp >= lo && cp <= hi)
    );
    if (matched.length === 0) continue;

    const relFile = srcMatch[1];
    const outName = path.basename(relFile);
    jobs.push({
      srcFile: path.join(FONTSOURCE_DIR, relFile),
      outFile: path.join(OUT_FONT_DIR, outName),
      outName,
      matched,
      unicodeRange: formatUnicodeRange(matched),
    });
  }

  fs.mkdirSync(OUT_FONT_DIR, { recursive: true });
  const expectedNames = new Set(jobs.map((j) => j.outName));
  for (const existing of fs.readdirSync(OUT_FONT_DIR)) {
    if (existing.endsWith(".woff2") && !expectedNames.has(existing)) {
      fs.unlinkSync(path.join(OUT_FONT_DIR, existing));
    }
  }

  const pyScript = `
import json, sys
from fontTools.ttLib import TTFont
from fontTools.subset import Subsetter, Options

jobs = json.loads(sys.stdin.read())
opts = Options()
opts.flavor = "woff2"
opts.layout_features = ["*"]

results = []
for job in jobs:
  font = TTFont(job["srcFile"])
  cmap = set(font.getBestCmap().keys())
  actual = sorted(cp for cp in job["matched"] if cp in cmap)
  if not actual:
    continue
  subsetter = Subsetter(options=opts)
  subsetter.populate(unicodes=actual)
  subsetter.subset(font)
  font.save(job["outFile"])
  results.append({
    "outName": job["outName"],
    "actual": actual,
  })
print(json.dumps(results))
`;

  const resJson = execFileSync(pyBin, ["-c", pyScript], {
    input: JSON.stringify(jobs),
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  const kept = JSON.parse(resJson);

  let totalBytes = 0;
  const cssLines = ["/* 自动由 scripts/subset-fonts.mjs 按站点字符集裁剪生成 */"];
  const keptNames = [];

  for (const entry of kept) {
    const fileSize = fs.statSync(path.join(OUT_FONT_DIR, entry.outName)).size;
    totalBytes += fileSize;
    keptNames.push(entry.outName);
    const range = formatUnicodeRange(entry.actual);
    cssLines.push(`@font-face {
  font-family: 'Noto Sans SC Variable';
  font-style: normal;
  font-display: swap;
  font-weight: 100 900;
  src: url('/fonts/noto-sans-sc/${entry.outName}') format('woff2-variations');
  unicode-range: ${range};
}`);
  }

  fs.writeFileSync(OUT_CSS, cssLines.join("\n\n") + "\n");
  const totalKB = Math.round(totalBytes / 1024);
  fs.writeFileSync(
    MANIFEST_JSON,
    JSON.stringify({ hash, codepointsCount: codepoints.length, totalKB, files: keptNames }, null, 2) + "\n"
  );

  console.log(
    `✅ Font subsetting complete in ${Date.now() - startTime}ms: ${keptNames.length}/${blocks.length} slices kept, ${totalKB} KB total (${codepoints.length} codepoints).`
  );
}

subsetFonts();
