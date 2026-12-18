export type ThemeMode = "light" | "dark";

export const THEME_TRANSITION_MS = 700;

/**
 * 按设备本地时间返回默认主题：
 * 08:00 - 18:00（含）为日间模式，18:01 - 次日 07:59 为夜间模式。
 */
export function getDeviceTimeTheme(date: Date = new Date()): ThemeMode {
  const totalMinutes = date.getHours() * 60 + date.getMinutes();
  return totalMinutes >= 480 && totalMinutes <= 1080 ? "light" : "dark";
}

export const THEME_INIT_SCRIPT =
  '(function(){try{localStorage.removeItem("theme")}catch(e){}var d=new Date(),m=d.getHours()*60+d.getMinutes(),t=m>=480&&m<=1080?"light":"dark",r=document.documentElement;r.classList.remove("light","dark");r.classList.add(t);r.style.colorScheme=t;})();';
