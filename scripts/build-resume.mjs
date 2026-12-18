import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const contentPath = path.join(rootDir, "src", "data", "site-content.json");
const portraitPath = path.join(rootDir, "assets", "resume-portrait.jpg");
const pdfOutPath = path.join(rootDir, "public", "Rubber-Resume.pdf");
const hashCachePath = path.join(rootDir, "assets", ".resume-hash");

function findChromiumExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    "/Users/rubber/Library/Caches/ms-playwright/chromium-1223/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function loadPlaywright() {
  const pathsToTry = ["playwright-core", "/Users/rubber/.hermes/hermes-agent/node_modules/playwright-core"];
  for (const id of pathsToTry) {
    try {
      return require(id);
    } catch {
      // try next
    }
  }
  return null;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildResumeHtml(content, portraitDataUri) {
  const { profile, experiences, resumeOrder, resumeDocumentaryProjects } = content;
  const expById = new Map(experiences.map((e) => [e.id, e]));
  const orderedJobs = resumeOrder.map((id) => expById.get(id)).filter(Boolean);

  const renderBullets = (bullets) =>
    bullets
      .map(
        (b) => `<li><strong>${escapeHtml(b.title)}</strong>：${b.html}</li>`
      )
      .join("\n          ");

  const jobsHtml = orderedJobs
    .map(
      (job) => `
      <div class="job-item">
        <div class="job-top">
          <div class="job-company-role">
            <span class="job-company">${escapeHtml(job.resumeCompany || job.company)}</span>
            <span class="job-role">${escapeHtml(job.role)}</span>
          </div>
          <span class="job-period">${escapeHtml(job.period.replace(" - ", " — "))}</span>
        </div>
        <ul class="job-points">
          ${renderBullets(job.resumeBullets || [])}
        </ul>
      </div>`
    )
    .join("\n");

  const docHtml = `
      <div class="job-item">
        <div class="job-top">
          <div class="job-company-role">
            <span class="job-company">${escapeHtml(resumeDocumentaryProjects.company)}</span>
            <span class="job-role">${escapeHtml(resumeDocumentaryProjects.role)}</span>
          </div>
          <span class="job-period">${escapeHtml(resumeDocumentaryProjects.period)}</span>
        </div>
        <ul class="job-points">
          ${renderBullets(resumeDocumentaryProjects.bullets)}
        </ul>
      </div>`;

  const primaryHost = profile.primaryUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(profile.name)} · 个人简历</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }
    html, body { width: 210mm; height: 297mm; max-height: 297mm; background-color: #FFFFFF; }
    body {
      margin: 0 auto;
      padding: 13.5mm 17mm 12.5mm 17mm;
      color: #1e293b;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif;
      font-size: 8.85pt;
      line-height: 1.48;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; padding-bottom: 11px; border-bottom: 1px solid #e2e8f0; }
    .header-main { flex: 1; min-width: 0; }
    .name-title-row { display: flex; align-items: baseline; gap: 10px; }
    .name { font-size: 22.5pt; font-weight: 800; letter-spacing: -0.03em; color: #0f172a; line-height: 1.05; }
    .role-badge { font-size: 10.8pt; font-weight: 700; color: #3b82f6; letter-spacing: -0.01em; }
    .tagline { font-size: 8.7pt; color: #64748b; margin-top: 3.5px; font-weight: 500; }
    .contact-bar { margin-top: 6.5px; display: flex; flex-wrap: wrap; align-items: center; gap: 12px; font-size: 8.4pt; color: #475569; }
    .contact-item { display: inline-flex; align-items: center; gap: 3px; }
    .contact-item strong { color: #1e293b; }
    .contact-item a { color: #3b82f6; text-decoration: none; font-weight: 500; }
    .bio-text { margin-top: 7px; font-size: 8.5pt; line-height: 1.48; color: #334155; }
    .header-photo { flex-shrink: 0; width: 28mm; height: 37.3mm; border-radius: 3px; overflow: hidden; background: #f8fafc; }
    .header-photo img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .section { margin-top: 11px; }
    .section-header { display: flex; align-items: center; gap: 8px; margin-bottom: 7px; }
    .section-title { font-size: 10.2pt; font-weight: 700; color: #0f172a; letter-spacing: 0.02em; white-space: nowrap; }
    .section-line { flex: 1; height: 1px; background: #e2e8f0; }
    .job-item { margin-bottom: 8px; }
    .job-item:last-child { margin-bottom: 0; }
    .job-top { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 2.5px; }
    .job-company-role { display: flex; align-items: baseline; gap: 8px; }
    .job-company { font-size: 9.4pt; font-weight: 700; color: #0f172a; }
    .job-role { font-size: 8.6pt; font-weight: 600; color: #3b82f6; }
    .job-period { font-size: 8pt; font-weight: 500; color: #64748b; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .job-points { padding-left: 14px; list-style-type: disc; color: #334155; font-size: 8.35pt; line-height: 1.46; }
    .job-points li { margin-bottom: 2.5px; }
    .job-points li:last-child { margin-bottom: 0; }
    .job-points li::marker { color: #3b82f6; }
    .job-points strong { color: #0f172a; font-weight: 600; }
    .skills-grid { display: grid; grid-template-columns: 86px 1fr; row-gap: 5.5px; column-gap: 10px; font-size: 8.3pt; line-height: 1.45; align-items: baseline; }
    .skills-label { font-weight: 700; color: #1e293b; text-align: right; }
    .skills-content { color: #334155; }
    .skills-content span.highlight { color: #0f172a; font-weight: 600; }
    .skills-content span.tag { display: inline-block; margin: 1px 2px; padding: 0.5px 5px; border-radius: 3px; background: rgba(59, 130, 246, 0.08); color: #2563eb; font-size: 7.6pt; font-weight: 500; }
    .footer { padding-top: 6px; border-top: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: center; font-size: 7.2pt; color: #94a3b8; }
    .footer a { color: #3b82f6; text-decoration: none; }
  </style>
</head>
<body>
  <div>
    <header class="header">
      <div class="header-main">
        <div class="name-title-row">
          <h1 class="name">${escapeHtml(profile.name)}</h1>
          <span class="role-badge">${escapeHtml(profile.role)} · ${escapeHtml(profile.englishRole)}</span>
        </div>
        <div class="tagline">${escapeHtml(profile.resume.tagline)}</div>
        <div class="contact-bar">
          <span class="contact-item">电话：<strong>${escapeHtml(profile.phoneDisplay)}</strong></span>
          <span class="contact-item">邮箱：<a href="mailto:${escapeHtml(profile.email)}">${escapeHtml(profile.email)}</a></span>
          <span class="contact-item">坐标：${escapeHtml(profile.location)}</span>
          <span class="contact-item">作品集：<a href="${escapeHtml(profile.primaryUrl)}" target="_blank">${escapeHtml(primaryHost)}</a> <a href="${escapeHtml(profile.mirrorUrl)}" target="_blank">（国内直连）</a></span>
        </div>
        <p class="bio-text">${escapeHtml(profile.resume.summary)}</p>
      </div>
      <div class="header-photo">
        <img src="${portraitDataUri}" alt="${escapeHtml(profile.name)}">
      </div>
    </header>

    <section class="section">
      <div class="section-header">
        <span class="section-title">工作经历 / WORK EXPERIENCE</span>
        <div class="section-line"></div>
      </div>
      ${jobsHtml}
      ${docHtml}
    </section>

    <section class="section">
      <div class="section-header">
        <span class="section-title">核心技能矩阵 / SKILLS &amp; CAPABILITIES</span>
        <div class="section-line"></div>
      </div>
      <div class="skills-grid">
        <div class="skills-label">视听与后期</div>
        <div class="skills-content">
          <span class="highlight">Premiere Pro</span> · <span class="highlight">After Effects</span> · <span class="highlight">DaVinci Resolve</span> · Final Cut Pro · <span class="highlight">OBS 推流导播</span> · Photoshop · Lightroom · Capture One · Cavalry / Blender <span class="tag">学习中</span>
        </div>
        <div class="skills-label">AI 研发与提效</div>
        <div class="skills-content">
          <span class="highlight">Agent Skill 架构调优</span> · <span class="highlight">OpenCode / Antigravity / Codex</span> · HyperFrames 视频代码化 · ASR 语音识别流水线 · Python 媒体爬虫 · Markdown
        </div>
        <div class="skills-label">管理与现场</div>
        <div class="skills-content">
          <span class="highlight">团队 OKR 制定与复盘</span> · <span class="highlight">视频生产 SOP 体系</span> · 跨部门协同机制 · 单反/微单全流程拍摄 · 商业影棚布光 · 手持云台稳定器 · C1 驾驶
        </div>
      </div>
    </section>
  </div>

  <footer class="footer">
    <span>${escapeHtml(profile.name)} · 个人求职简历</span>
    <span>在线作品集：<a href="${escapeHtml(profile.primaryUrl)}">${escapeHtml(primaryHost)}</a> · <a href="${escapeHtml(profile.mirrorUrl)}">国内直连 ↗</a></span>
    <span>${escapeHtml(profile.resume.footerNote)}</span>
  </footer>
</body>
</html>`;
}

async function buildResume() {
  const contentRaw = fs.readFileSync(contentPath, "utf8");
  const portraitBuf = fs.existsSync(portraitPath) ? fs.readFileSync(portraitPath) : Buffer.alloc(0);
  const scriptRaw = fs.readFileSync(__filename, "utf8");
  const currentHash = crypto
    .createHash("sha256")
    .update(contentRaw)
    .update(portraitBuf)
    .update(scriptRaw)
    .digest("hex");

  const cachedHash = fs.existsSync(hashCachePath) ? fs.readFileSync(hashCachePath, "utf8").trim() : "";
  if (fs.existsSync(pdfOutPath) && cachedHash === currentHash) {
    console.log("📄 Resume PDF up to date (cached hash match).");
    return;
  }

  const chromiumExec = findChromiumExecutable();
  const playwright = loadPlaywright();
  if (!chromiumExec || !playwright) {
    if (fs.existsSync(pdfOutPath)) {
      console.log("📄 Skipping resume PDF regeneration (no headless Chromium in environment; using committed PDF).");
      return;
    }
    throw new Error("Missing Chromium/playwright-core and public/Rubber-Resume.pdf does not exist.");
  }

  const content = JSON.parse(contentRaw);
  const portraitDataUri = `data:image/jpeg;base64,${portraitBuf.toString("base64")}`;
  const html = buildResumeHtml(content, portraitDataUri);

  const browser = await playwright.chromium.launch({
    executablePath: chromiumExec,
    headless: true,
    args: ["--no-sandbox"],
  });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle" });
    await page.pdf({
      path: pdfOutPath,
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
    });
  } finally {
    await browser.close();
  }

  fs.writeFileSync(hashCachePath, currentHash + "\n");
  console.log(`✅ Built single-page A4 resume PDF from site-content.json -> ${path.relative(rootDir, pdfOutPath)}`);
}

buildResume().catch((err) => {
  console.error(err);
  process.exit(1);
});
