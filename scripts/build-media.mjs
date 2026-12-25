import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const VIDEO_SRC_DIR = path.join(rootDir, "assets", "video-thumbnails");
const PHOTO_SRC_DIR = path.join(rootDir, "assets", "photography");

const MEDIA_OUT_ROOT = path.join(rootDir, "public", "media");
const VIDEO_THUMB_OUT = path.join(MEDIA_OUT_ROOT, "thumbs", "video");
const PHOTO_THUMB_OUT = path.join(MEDIA_OUT_ROOT, "thumbs", "photography");
const PHOTO_FULL_OUT = path.join(MEDIA_OUT_ROOT, "full", "photography");
const MANIFEST_OUT = path.join(rootDir, "src", "data", "photography.generated.ts");
const FILMSTRIP_OUT = path.join(rootDir, "src", "data", "photography-filmstrip.generated.ts");

const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

// 已知项目目录的显示名称、分组与排序权重
const PROJECT_PRESETS = new Map([
  ["个人摄影", { id: "personal-photography", title: "个人摄影", group: "personal", order: 0 }],
  ["TodayWellSpent拍摄案例/22 年全系产品结合人像拍摄", { id: "tws-22-portrait", title: "22 年全系产品结合人像拍摄", group: "tws", order: 1 }],
  ["TodayWellSpent拍摄案例/23 年全系产品结合人像拍摄", { id: "tws-23-portrait", title: "23 年全系产品结合人像拍摄", group: "tws", order: 2 }],
  ["TodayWellSpent拍摄案例/23 年圣诞 Campaign 拍摄", { id: "tws-23-xmas", title: "23 年圣诞 Campaign 拍摄", group: "tws", order: 3 }],
  ["TodayWellSpent拍摄案例/Lamy联名笔拍摄", { id: "tws-lamy", title: "Lamy联名笔拍摄", group: "tws", order: 4 }],
  ["TodayWellSpent拍摄案例/好好喝水杯拍摄", { id: "tws-water-cup", title: "好好喝水杯拍摄", group: "tws", order: 5 }],
  ["TodayWellSpent拍摄案例/好好生活手册拍摄", { id: "tws-handbook", title: "好好生活手册拍摄", group: "tws", order: 6 }],
  ["TodayWellSpent拍摄案例/好好睡精油", { id: "tws-oil", title: "好好睡精油", group: "tws", order: 7 }],
  ["TodayWellSpent拍摄案例/活动拍摄", { id: "tws-event", title: "活动拍摄", group: "tws", order: 8 }],
  ["TodayWellSpent拍摄案例/社交媒体用途日常拍摄", { id: "tws-social", title: "社交媒体用途日常拍摄", group: "tws", order: 9 }],
  ["TodayWellSpent拍摄案例/速写本拍摄", { id: "tws-sketchbook", title: "速写本拍摄", group: "tws", order: 10 }],
]);

function walkImages(dirPath, out = []) {
  if (!fs.existsSync(dirPath)) return out;
  const entries = fs.readdirSync(dirPath).sort((a, b) => a.localeCompare(b, "en"));
  for (const name of entries) {
    if (name === ".DS_Store") continue;
    const fullPath = path.join(dirPath, name);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      walkImages(fullPath, out);
    } else if (IMAGE_EXTS.has(path.extname(name).toLowerCase())) {
      out.push(fullPath);
    }
  }
  return out;
}

function isUpToDate(srcPath, destPath) {
  if (!fs.existsSync(destPath)) return false;
  return fs.statSync(destPath).mtimeMs >= fs.statSync(srcPath).mtimeMs;
}

async function runPool(items, concurrency, fn) {
  let idx = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (idx < items.length) {
      const i = idx++;
      await fn(items[i], i);
    }
  });
  await Promise.all(workers);
}

function cleanOrphans(dirPath, expectedFiles) {
  if (!fs.existsSync(dirPath)) return 0;
  let removed = 0;
  const entries = fs.readdirSync(dirPath);
  for (const name of entries) {
    const full = path.join(dirPath, name);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      removed += cleanOrphans(full, expectedFiles);
      if (fs.readdirSync(full).length === 0) fs.rmdirSync(full);
    } else if (!expectedFiles.has(full)) {
      fs.unlinkSync(full);
      removed++;
    }
  }
  return removed;
}

export async function buildMedia() {
  const startTime = Date.now();
  const expectedFiles = new Set();
  let created = 0;
  let cached = 0;

  // 1. 构建视频封面 WebP 缩略图
  const videoFiles = walkImages(VIDEO_SRC_DIR);
  await runPool(videoFiles, 6, async (srcFile) => {
    const rel = path.relative(VIDEO_SRC_DIR, srcFile);
    const parsed = path.parse(rel);
    const outFile = path.join(VIDEO_THUMB_OUT, parsed.dir, `${parsed.name}.webp`);
    expectedFiles.add(outFile);

    if (isUpToDate(srcFile, outFile)) {
      cached++;
      return;
    }
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    await sharp(srcFile)
      .rotate()
      .resize({ width: 480, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(outFile);
    created++;
  });

  // 2. 扫描摄影原图、SHA-1 自动去重，并生成 480w thumb 与 1920w full 两档 WebP
  const photoFiles = walkImages(PHOTO_SRC_DIR);
  const seenHashes = new Map();
  const dedupedPhotos = [];
  let dupSkipped = 0;

  for (const srcFile of photoFiles) {
    const hash = crypto.createHash("sha1").update(fs.readFileSync(srcFile)).digest("hex");
    if (seenHashes.has(hash)) {
      console.warn(`⚠️ Skipping byte-identical duplicate: ${path.relative(rootDir, srcFile)} (matches ${seenHashes.get(hash)})`);
      dupSkipped++;
      continue;
    }
    seenHashes.set(hash, path.relative(rootDir, srcFile));
    dedupedPhotos.push({ srcFile, hash });
  }

  const projectMap = new Map();

  await runPool(dedupedPhotos, 6, async ({ srcFile, hash }) => {
    const rel = path.relative(PHOTO_SRC_DIR, srcFile);
    const parsed = path.parse(rel);
    const relDir = parsed.dir.split(path.sep).join("/");
    const dirSegs = parsed.dir ? parsed.dir.split(path.sep) : [];

    const preset = PROJECT_PRESETS.get(relDir);
    const projId =
      preset?.id ??
      "proj-" + crypto.createHash("sha1").update(relDir).digest("hex").slice(0, 8);
    const projTitle = preset?.title ?? (dirSegs[dirSegs.length - 1] || "摄影集");
    const projGroup = preset?.group ?? (relDir.startsWith("TodayWellSpent") ? "tws" : "personal");
    const projOrder = preset?.order ?? 999;

    const fileStem = hash.slice(0, 12);
    const thumbOut = path.join(PHOTO_THUMB_OUT, projId, `${fileStem}.webp`);
    const fullOut = path.join(PHOTO_FULL_OUT, projId, `${fileStem}.webp`);
    expectedFiles.add(thumbOut);
    expectedFiles.add(fullOut);

    fs.mkdirSync(path.dirname(thumbOut), { recursive: true });
    fs.mkdirSync(path.dirname(fullOut), { recursive: true });

    if (isUpToDate(srcFile, thumbOut)) {
      cached++;
    } else {
      await sharp(srcFile)
        .rotate()
        .resize({ width: 480, withoutEnlargement: true })
        .webp({ quality: 78 })
        .toFile(thumbOut);
      created++;
    }

    if (isUpToDate(srcFile, fullOut)) {
      cached++;
    } else {
      await sharp(srcFile)
        .rotate()
        .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 86 })
        .toFile(fullOut);
      created++;
    }

    const meta = await sharp(fullOut).metadata();
    const width = meta.width || 1600;
    const height = meta.height || 1200;

    const thumbSrc = `/media/thumbs/photography/${projId}/${fileStem}.webp`;
    const fullSrc = `/media/full/photography/${projId}/${fileStem}.webp`;

    if (!projectMap.has(relDir)) {
      projectMap.set(relDir, {
        id: projId,
        title: projTitle,
        group: projGroup,
        folder: relDir,
        order: projOrder,
        items: [],
      });
    }
    projectMap.get(relDir).items.push({
      sortKey: rel,
      thumbSrc,
      fullSrc,
      width,
      height,
    });
  });

  // 3. 清理旧产物孤儿文件
  const orphansRemoved = cleanOrphans(MEDIA_OUT_ROOT, expectedFiles);

  // 4. 组装确定性有序清单并生成 TypeScript 数据模块
  const projects = Array.from(projectMap.values())
    .sort((a, b) => a.order - b.order || a.folder.localeCompare(b.folder, "en"))
    .map((proj) => {
      proj.items.sort((a, b) => a.sortKey.localeCompare(b.sortKey, "en"));
      return {
        id: proj.id,
        title: proj.title,
        group: proj.group,
        folder: proj.folder,
        photos: proj.items.map((item, idx) => ({
          id: `${proj.id}-${idx}`,
          thumbSrc: item.thumbSrc,
          fullSrc: item.fullSrc,
          width: item.width,
          height: item.height,
        })),
      };
    });

  let totalAll = 0;
  let totalTws = 0;
  let totalPersonal = 0;
  for (const p of projects) {
    totalAll += p.photos.length;
    if (p.group === "tws") totalTws += p.photos.length;
    if (p.group === "personal") totalPersonal += p.photos.length;
  }

  const generated = `// 此文件由 scripts/build-media.mjs 自动生成，请勿手工编辑
export interface PhotoAsset {
  id: string;
  thumbSrc: string;
  fullSrc: string;
  width: number;
  height: number;
}

export interface PhotoProject {
  id: string;
  title: string;
  group: "personal" | "tws";
  folder: string;
  photos: PhotoAsset[];
}

export interface FilmPhotoCard {
  projectId: string;
  projectTitle: string;
  group: "personal" | "tws";
  thumbSrc: string;
  photoIndex: number;
}

export const PHOTO_COUNTS = {
  all: ${totalAll},
  tws: ${totalTws},
  personal: ${totalPersonal},
} as const;

export const photoProjects: PhotoProject[] = ${JSON.stringify(projects, null, 2)};

export const DEFAULT_SIX_PHOTOS: FilmPhotoCard[] = photoProjects.slice(0, 6).map((proj) => ({
  projectId: proj.id,
  projectTitle: proj.title,
  group: proj.group,
  thumbSrc: proj.photos[0]?.thumbSrc || "",
  photoIndex: 0,
}));

export function getRandomSixPhotos(): FilmPhotoCard[] {
  const shuffledProjects = photoProjects.slice();
  for (let i = shuffledProjects.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffledProjects[i], shuffledProjects[j]] = [shuffledProjects[j], shuffledProjects[i]];
  }
  return shuffledProjects.slice(0, 6).map((proj) => {
    const randomIndex = Math.floor(Math.random() * proj.photos.length);
    return {
      projectId: proj.id,
      projectTitle: proj.title,
      group: proj.group,
      thumbSrc: proj.photos[randomIndex]?.thumbSrc || "",
      photoIndex: randomIndex,
    };
  });
}
`;

  const prevManifest = fs.existsSync(MANIFEST_OUT) ? fs.readFileSync(MANIFEST_OUT, "utf8") : "";
  if (prevManifest !== generated) {
    fs.writeFileSync(MANIFEST_OUT, generated);
  }

  // 5. 生成首屏轻量胶卷随机轮播清单（每项目最多取前 3 张缩略图，避免首屏打包 209 张完整数据）
  const filmstripProjects = projects.map((proj) => ({
    id: proj.id,
    title: proj.title,
    group: proj.group,
    thumbs: proj.photos.slice(0, 3).map((p, idx) => ({
      thumbSrc: p.thumbSrc,
      photoIndex: idx,
    })),
  }));

  const filmstripCode = `// 此文件由 scripts/build-media.mjs 自动生成，请勿手工编辑
export interface FilmPhotoCard {
  projectId: string;
  projectTitle: string;
  group: "personal" | "tws";
  thumbSrc: string;
  photoIndex: number;
}

const FILMSTRIP_PROJECTS = ${JSON.stringify(filmstripProjects, null, 2)} as const;

export const DEFAULT_SIX_PHOTOS: FilmPhotoCard[] = FILMSTRIP_PROJECTS.slice(0, 6).map((proj) => ({
  projectId: proj.id,
  projectTitle: proj.title,
  group: proj.group,
  thumbSrc: proj.thumbs[0]?.thumbSrc || "",
  photoIndex: proj.thumbs[0]?.photoIndex ?? 0,
}));

export function getRandomSixPhotos(): FilmPhotoCard[] {
  const shuffled = FILMSTRIP_PROJECTS.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, 6).map((proj) => {
    const pick = proj.thumbs[Math.floor(Math.random() * proj.thumbs.length)];
    return {
      projectId: proj.id,
      projectTitle: proj.title,
      group: proj.group,
      thumbSrc: pick?.thumbSrc || "",
      photoIndex: pick?.photoIndex ?? 0,
    };
  });
}
`;

  const prevFilmstrip = fs.existsSync(FILMSTRIP_OUT) ? fs.readFileSync(FILMSTRIP_OUT, "utf8") : "";
  if (prevFilmstrip !== filmstripCode) {
    fs.writeFileSync(FILMSTRIP_OUT, filmstripCode);
  }

  const ms = Date.now() - startTime;
  console.log(
    `🖼️ Media pipeline ready in ${ms}ms (${projects.length} projects, ${totalAll} photos, ${videoFiles.length} video thumbs | created: ${created}, cached: ${cached}, dupSkipped: ${dupSkipped}, orphansRemoved: ${orphansRemoved})`
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  buildMedia().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
