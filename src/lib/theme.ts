export type ThemeMode = "light" | "dark";

export const THEME_TRANSITION_MS = 700;

export const THEME_COLORS: Record<ThemeMode, string> = {
  light: "#FFFFFF",
  dark: "#0C0C0C",
};

let baseThemeColor: string | null = null;
let overrideThemeColor: string | null = null;

function resolveActiveThemeColor(): string {
  if (overrideThemeColor) return overrideThemeColor;
  if (baseThemeColor) return baseThemeColor;
  if (typeof document !== "undefined" && document.documentElement.classList.contains("dark")) {
    return THEME_COLORS.dark;
  }
  return THEME_COLORS.light;
}

function applyMetaThemeColor(color: string) {
  if (typeof document === "undefined" || !document.head) return;
  const metas = Array.from(
    document.head.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
  );
  // 清理带 media 条件或重复的 theme-color 标签，避免 iOS Safari 读取过期值
  let target = metas.find((m) => !m.hasAttribute("media")) ?? null;
  for (const m of metas) {
    if (m !== target) m.remove();
  }
  if (!target) {
    target = document.createElement("meta");
    target.setAttribute("name", "theme-color");
    target.setAttribute("content", color);
    document.head.appendChild(target);
    return;
  }
  if (target.getAttribute("content")?.toLowerCase() !== color.toLowerCase()) {
    // 替换节点以强制 iOS Safari 立即重绘状态栏与底部地址栏底色
    const next = document.createElement("meta");
    next.setAttribute("name", "theme-color");
    next.setAttribute("content", color);
    target.replaceWith(next);
  }
}

export function syncDocumentThemeColor(modeOrColor?: ThemeMode | string) {
  if (modeOrColor === "light" || modeOrColor === "dark") {
    baseThemeColor = THEME_COLORS[modeOrColor];
  } else if (typeof modeOrColor === "string" && modeOrColor.trim()) {
    baseThemeColor = modeOrColor;
  }
  applyMetaThemeColor(resolveActiveThemeColor());
}

export function setThemeColorOverride(color: string | null) {
  overrideThemeColor = color;
  applyMetaThemeColor(resolveActiveThemeColor());
}

/**
 * 按设备本地时间返回默认主题：
 * 08:00 - 18:00（含）为日间模式，18:01 - 次日 07:59 为夜间模式。
 */
export function getDeviceTimeTheme(date: Date = new Date()): ThemeMode {
  const totalMinutes = date.getHours() * 60 + date.getMinutes();
  return totalMinutes >= 480 && totalMinutes <= 1080 ? "light" : "dark";
}

/** 计算距下一个自动主题切换边界（08:00 或 18:01）的毫秒数 */
export function getMsUntilNextThemeBoundary(date: Date = new Date()): number {
  const next = new Date(date.getTime());
  const totalMinutes = date.getHours() * 60 + date.getMinutes();
  if (totalMinutes < 480) {
    next.setHours(8, 0, 0, 50);
  } else if (totalMinutes <= 1080) {
    next.setHours(18, 1, 0, 50);
  } else {
    next.setDate(next.getDate() + 1);
    next.setHours(8, 0, 0, 50);
  }
  return Math.max(1000, next.getTime() - date.getTime());
}

export const THEME_INIT_SCRIPT =
  '(function(){try{localStorage.removeItem("theme")}catch(e){}var d=new Date(),m=d.getHours()*60+d.getMinutes(),t=m>=480&&m<=1080?"light":"dark",c=t==="dark"?"#0C0C0C":"#FFFFFF",cs=t==="light"?"only light":"dark",r=document.documentElement;r.classList.remove("light","dark");r.classList.add(t);r.style.colorScheme=cs;r.style.backgroundColor=c;var h=document.head;if(h){var ms=h.querySelectorAll(\'meta[name="theme-color"]\'),k=null;for(var i=0;i<ms.length;i++){if(!k&&!ms[i].hasAttribute("media")){k=ms[i]}else{ms[i].remove()}}if(!k){k=document.createElement("meta");k.setAttribute("name","theme-color");h.appendChild(k)}k.setAttribute("content",c)}})();';
