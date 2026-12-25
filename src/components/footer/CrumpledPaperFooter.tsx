"use client";

import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useId,
  useCallback,
} from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { motion, useReducedMotion, useMotionValue, animate } from "motion/react";
import { Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { unlockRuidoAudio, useRuidoSound } from "@/lib/sound";
import { useTheme } from "@/components/ThemeProvider";
import { ModalShell } from "@/components/ui/modal-shell";
import { SITE_PROFILE, SOCIAL_LINKS } from "@/data/site-content";
import type {
  CrumpledPaperStageHandle,
  PaperStageRect,
} from "@/components/ui/crumpled-ball-3d";

const CrumpledPaperStage = dynamic(
  () => import("@/components/ui/crumpled-ball-3d").then((m) => m.CrumpledPaperStage),
  { ssr: false }
);

type SheetPhase = "collapsed" | "unfolding" | "open" | "crumpling";

/** 同帧同步 WebGL 3D 纸张与顶层 CSS 纸张卡片的平滑重叠不透明度（零闪顿交接） */
function syncCardHandoffOpacity(
  el: HTMLElement | null,
  motionVal: ReturnType<typeof useMotionValue<number>>,
  t: number
) {
  const u = Math.max(0, Math.min(1, (t - 0.72) / 0.28));
  const alpha = u * u * (3 - 2 * u);
  motionVal.jump(alpha);
  if (el) {
    el.style.opacity = alpha.toFixed(4);
  }
}

/**
 * 原生 <dialog>.showModal() 会将外部 document.body 设为 inert，
 * 非 HTTPS 或受限 WebView 兜底复制必须把 <textarea> 挂在 <dialog> 内部。
 */
function fallbackCopyInModal(text: string, modalContainer: HTMLElement | null): boolean {
  const mountRoot = modalContainer?.closest("dialog") ?? modalContainer ?? document.body;
  const activeBefore = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const restoreKeyboardFocus = Boolean(activeBefore?.matches(":focus-visible"));

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.readOnly = true;
  textarea.setAttribute("aria-hidden", "true");
  textarea.tabIndex = -1;
  textarea.style.cssText =
    "position:fixed;top:0;left:0;width:1px;height:1px;padding:0;border:0;opacity:0;pointer-events:none;font-size:16px;-webkit-user-select:text;user-select:text;";
  mountRoot.appendChild(textarea);

  try {
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    textarea.remove();
    window.getSelection()?.removeAllRanges();
    if (restoreKeyboardFocus && activeBefore?.isConnected) {
      activeBefore.focus({ preventScroll: true });
    }
  }
}

async function copyTextWithFallback(
  text: string,
  modalContainer: HTMLElement | null
): Promise<boolean> {
  if (typeof window !== "undefined" && window.isSecureContext && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // iOS Safari / 微信等受限 WebView 可能拒绝异步 clipboard API，回退到同步 execCommand
    }
  }
  return fallbackCopyInModal(text, modalContainer);
}

export function CrumpledPaperFooter() {
  const [isVisible, setIsVisible] = useState(false);
  const [hasRevealedOnce, setHasRevealedOnce] = useState(false);
  const [phase, setPhase] = useState<SheetPhase>("collapsed");
  const [copiedWeChat, setCopiedWeChat] = useState(false);
  const [webglOk, setWebglOk] = useState(true);
  const [activePaperTexUrl, setActivePaperTexUrl] = useState<string | undefined>(undefined);
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const isDarkRef = useRef(isDark);
  useLayoutEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  const shouldReduceMotion = useReducedMotion();
  const sheetPanelRef = useRef<HTMLDivElement>(null);
  const lastRectRef = useRef<PaperStageRect | null>(null);
  const copyTimerRef = useRef<number | undefined>(undefined);
  const stageHandleRef = useRef<CrumpledPaperStageHandle | null>(null);
  const contactTitleId = useId();

  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const cardOpacity = useMotionValue(0);

  const playClose = useRuidoSound("close");
  const playCopySuccess = useRuidoSound("success");

  // 监测底部技能板块：接近视口时按需预取 WebGL 与当前主题纸张纹理，进入视口时滚入纸团
  useEffect(() => {
    const targetEl = document.getElementById("skills");
    if (!targetEl) return;

    let prewarmed = false;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;

    const warmAssets = () => {
      if (prewarmed || conn?.saveData) return;
      prewarmed = true;
      void Promise.all([
        import("@/components/ui/crumpled-ball-3d"),
        import("@/lib/paper-texture"),
      ]).then(([ballMod, texMod]) => {
        const darkNow = isDarkRef.current;
        ballMod.prewarmCrumpledPaper(darkNow);
        setActivePaperTexUrl(texMod.getBakedCardTextureUrl(darkNow ? "dark" : "light"));
      });
    };

    const prewarmObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          warmAssets();
          prewarmObserver.disconnect();
        }
      },
      { rootMargin: "0px 0px 650px 0px", threshold: 0 }
    );
    prewarmObserver.observe(targetEl);

    const observer = new IntersectionObserver(
      ([entry]) => {
        const shouldShow = entry.isIntersecting;
        setIsVisible(shouldShow);
        if (shouldShow) {
          setHasRevealedOnce(true);
        } else {
          stageHandleRef.current?.resetBall();
          setPhase("collapsed");
        }
      },
      { rootMargin: "0px 0px -48px 0px", threshold: 0 }
    );

    observer.observe(targetEl);

    return () => {
      prewarmObserver.disconnect();
      observer.disconnect();
    };
  }, []);

  // 当已显示或展开过纸团且主题切换时，按需同步对应主题的烘焙纸纹
  useEffect(() => {
    if (!hasRevealedOnce) return;
    let cancelled = false;
    void import("@/lib/paper-texture").then((texMod) => {
      if (!cancelled) {
        setActivePaperTexUrl(texMod.getBakedCardTextureUrl(isDark ? "dark" : "light"));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [hasRevealedOnce, isDark]);

  // 关闭时清理复制定时器；画廊或视频弹窗开启时收起信笺避免双模态叠加
  useEffect(() => {
    const handleGalleryVisibility = (e: Event) => {
      const customEvent = e as CustomEvent<{ isOpen?: boolean }>;
      if (customEvent.detail?.isOpen) {
        stageHandleRef.current?.resetBall();
        setPhase("collapsed");
      }
    };
    window.addEventListener("gallery-visibility-change", handleGalleryVisibility);
    return () => {
      window.removeEventListener("gallery-visibility-change", handleGalleryVisibility);
      if (copyTimerRef.current !== undefined) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const resetTilt = useCallback(() => {
    animate(tiltX, 0, { duration: 0.45, ease: "easeOut" });
    animate(tiltY, 0, { duration: 0.45, ease: "easeOut" });
  }, [tiltX, tiltY]);

  const handleSheetPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || shouldReduceMotion || phase !== "open") return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    animate(tiltX, -ny * 2.5, { duration: 0.45, ease: "easeOut" });
    animate(tiltY, nx * 3.1, { duration: 0.45, ease: "easeOut" });
  };

  // 实时跟踪打开后的自适应棉纸卡片屏幕坐标，供关闭揉纸过渡对齐使用
  useEffect(() => {
    if (phase !== "open" && phase !== "unfolding") return;
    const measure = () => {
      const r = sheetPanelRef.current?.getBoundingClientRect();
      if (r && r.width > 0 && r.height > 0) {
        lastRectRef.current = { left: r.left, top: r.top, width: r.width, height: r.height };
      }
    };
    measure();
    window.addEventListener("resize", measure, { passive: true });
    return () => window.removeEventListener("resize", measure);
  }, [phase]);

  // 展开过渡启动：测量刚挂载的自适应 CSS 卡片矩形，交由 WebGL 纸面同帧重叠展平并无缝交接
  useLayoutEffect(() => {
    if (phase !== "unfolding") return;
    const el = sheetPanelRef.current;
    const r = el?.getBoundingClientRect();
    if (!r || r.width <= 0 || r.height <= 0 || !stageHandleRef.current || !webglOk || shouldReduceMotion) {
      cardOpacity.jump(1);
      if (el) el.style.opacity = "1";
      queueMicrotask(() => setPhase("open"));
      return;
    }
    const rect: PaperStageRect = { left: r.left, top: r.top, width: r.width, height: r.height };
    lastRectRef.current = rect;
    syncCardHandoffOpacity(el, cardOpacity, 0);
    stageHandleRef.current.unfoldTo(
      rect,
      (t) => syncCardHandoffOpacity(sheetPanelRef.current, cardOpacity, t),
      () => {
        cardOpacity.jump(1);
        setPhase((cur) => (cur === "unfolding" ? "open" : cur));
      }
    );
  }, [phase, webglOk, shouldReduceMotion, cardOpacity]);

  const handleOpenSheet = () => {
    unlockRuidoAudio();
    if (!webglOk || shouldReduceMotion) {
      cardOpacity.jump(1);
      setPhase("open");
    } else {
      cardOpacity.jump(0);
      setPhase("unfolding");
    }
  };

  const handleRequestClose = useCallback(() => {
    if (phase === "collapsed" || phase === "crumpling") return;
    // 先立即归零 3D 倾斜角度再测量矩形，避免透视变形导致揉纸起手位置偏移
    tiltX.jump(0);
    tiltY.jump(0);

    const r = sheetPanelRef.current?.getBoundingClientRect();
    const rect =
      r && r.width > 0 && r.height > 0
        ? { left: r.left, top: r.top, width: r.width, height: r.height }
        : lastRectRef.current;

    playClose();

    if (!webglOk || shouldReduceMotion || !stageHandleRef.current || !rect) {
      cardOpacity.jump(0);
      setPhase("collapsed");
      return;
    }

    cardOpacity.jump(1);
    setPhase("crumpling");
    stageHandleRef.current.crumpleFrom(
      rect,
      (t) => syncCardHandoffOpacity(sheetPanelRef.current, cardOpacity, t),
      () => {
        cardOpacity.jump(0);
        setPhase("collapsed");
      }
    );
  }, [phase, webglOk, shouldReduceMotion, tiltX, tiltY, cardOpacity, playClose]);

  const handleCopyWeChat = async (val?: string) => {
    if (!val) return;
    const ok = await copyTextWithFallback(val, sheetPanelRef.current);
    unlockRuidoAudio();
    if (!ok) return;
    playCopySuccess();
    setCopiedWeChat(true);
    if (copyTimerRef.current !== undefined) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedWeChat(false);
      copyTimerRef.current = undefined;
    }, 2400);
  };

  const isDialogMounted = phase !== "collapsed";
  const isBackdropActive = phase === "unfolding" || phase === "open";
  const isInstantFlat = !webglOk || !!shouldReduceMotion;

  return (
    <>
      {/* 1. 背景压暗遮罩 */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{ opacity: isBackdropActive ? 1 : 0 }}
        transition={{
          duration: shouldReduceMotion ? 0.14 : isBackdropActive ? 0.36 : 0.48,
          ease: "easeOut",
        }}
        className="fixed inset-0 z-40 pointer-events-none bg-black/48 dark:bg-black/72 backdrop-blur-[2px]"
      />

      {/* 2. 全屏 WebGL 3D 纸团舞台（仅在纸团停驻及展平/揉拢过渡时绘制） */}
      {hasRevealedOnce && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[45] pointer-events-none overflow-hidden"
        >
          <CrumpledPaperStage
            isVisible={isVisible}
            isDark={isDark}
            isCardOpen={phase === "open"}
            reducedMotion={!!shouldReduceMotion}
            stageHandleRef={stageHandleRef}
            onWebGLStatus={setWebglOk}
            className="size-full"
          />
        </div>
      )}

      {/* 3. 右下角交互热区（精准覆盖 3D 纸团，由 ruido useBind 自动播放 open） */}
      <button
        type="button"
        data-ruido="open"
        onClick={handleOpenSheet}
        aria-label="展开联系方式与个人信息"
        aria-hidden={!isVisible || phase !== "collapsed"}
        tabIndex={isVisible && phase === "collapsed" ? 0 : -1}
        className={cn(
          "fixed bottom-6 right-5 sm:right-8 z-[46] size-20 sm:size-[68px] rounded-full select-none transition-transform duration-300",
          "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400",
          !webglOk &&
            "bg-[#f5f1e6] dark:bg-[#be9b74] border border-stone-300 dark:border-[#e6c7a2]/50 shadow-lg",
          isVisible && phase === "collapsed"
            ? "pointer-events-auto cursor-pointer hover:scale-105 active:scale-95"
            : "pointer-events-none opacity-0"
        )}
      />

      {/* 4. 方案 A 自适应高度纯 CSS 手工纸卡片模态（与 WebGL 同帧重叠交接，暗色自动切换高对比褐色牛皮纸） */}
      <ModalShell
        open={isDialogMounted}
        onRequestClose={handleRequestClose}
        onOpenChange={(open) => {
          if (!open) handleRequestClose();
        }}
        ariaLabelledBy={contactTitleId}
        initialFocusRef={sheetPanelRef}
        className="fixed inset-auto bottom-[max(1.5rem,env(safe-area-inset-bottom))] min-[370px]:bottom-9 sm:bottom-6 right-3 min-[370px]:right-5 sm:right-8 m-0 border-0 bg-transparent p-0 pt-9 overflow-visible max-w-none max-h-none open:block backdrop:bg-transparent"
      >
        {isDialogMounted && (
          <motion.div
            ref={sheetPanelRef}
            tabIndex={-1}
            style={
              isInstantFlat
                ? {
                    opacity: 1,
                    backgroundImage: activePaperTexUrl ? `url(${activePaperTexUrl})` : undefined,
                  }
                : {
                    opacity: cardOpacity,
                    backgroundImage: activePaperTexUrl ? `url(${activePaperTexUrl})` : undefined,
                    rotateX: tiltX,
                    rotateY: tiltY,
                    transformPerspective: 900,
                  }
            }
            onPointerMove={handleSheetPointerMove}
            onPointerLeave={resetTilt}
            className={cn(
              "relative w-[min(348px,calc(100vw-24px))] min-[370px]:w-[min(348px,calc(100vw-40px))] h-auto p-4 min-[370px]:p-5 sm:p-6 flex flex-col font-sans select-none outline-none rounded-[3px] bg-cover bg-center",
              "bg-[#f5f1e6] dark:bg-[#be9b74]",
              "border border-stone-900/12 dark:border-[#e6c7a2]/35",
              "shadow-[0_20px_50px_rgba(0,0,0,0.34),0_2px_8px_rgba(0,0,0,0.12)]",
              "dark:shadow-[inset_0_1px_0_rgba(255,236,210,0.28),0_24px_56px_rgba(0,0,0,0.72),0_2px_10px_rgba(0,0,0,0.4)]",
              phase === "crumpling" && "pointer-events-none"
            )}
          >
            {/* 头像：右边缘对齐卡片内容右边距，一半透出纸张上缘 */}
            <div className="absolute -top-8 sm:-top-9 right-5 sm:right-6 size-16 sm:size-18 rounded-full border-2 border-[#f5f1e6] dark:border-[#be9b74] shadow-md ring-1 ring-stone-900/10 dark:ring-[#2b1a0c]/20 overflow-hidden bg-white z-20">
              <Image
                src={SITE_PROFILE.avatar}
                alt=""
                width={72}
                height={72}
                className="size-full object-cover"
                unoptimized
              />
            </div>

            {/* 姓名与职位 */}
            <div className="pt-1 pr-20">
              <h1
                id={contactTitleId}
                className="text-xl leading-tight font-bold tracking-tight text-stone-900 dark:text-[#180f08]"
              >
                {SITE_PROFILE.name}
              </h1>
              <p className="text-xs text-stone-600 dark:text-[#3d2614] mt-0.5">{SITE_PROFILE.role}</p>
            </div>

            {/* 邮箱与电话 */}
            <div className="mt-4 sm:mt-5 space-y-2.5 font-mono text-xs select-text">
              <div className="flex items-center justify-between gap-2 border-b border-stone-900/12 dark:border-[#2b1a0c]/18 pb-2">
                <span className="text-[0.6875rem] font-semibold tracking-wider text-stone-600 dark:text-[#3d2614] uppercase select-none shrink-0">
                  MAIL
                </span>
                <a
                  href={`mailto:${SITE_PROFILE.email}`}
                  className="text-stone-900 dark:text-[#1a1008] hover:text-blue-700 dark:hover:text-[#6e2f07] transition-colors font-medium truncate rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-[#21140a]"
                >
                  {SITE_PROFILE.email}
                </a>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-stone-900/12 dark:border-[#2b1a0c]/18 pb-2 pt-0.5">
                <span className="text-[0.6875rem] font-semibold tracking-wider text-stone-600 dark:text-[#3d2614] uppercase select-none shrink-0">
                  PHONE
                </span>
                <a
                  href={`tel:${SITE_PROFILE.phone}`}
                  className="text-stone-900 dark:text-[#1a1008] hover:text-blue-700 dark:hover:text-[#6e2f07] transition-colors font-medium tabular-nums rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-[#21140a]"
                >
                  {SITE_PROFILE.phone}
                </a>
              </div>
            </div>

            {/* 社交图标 */}
            <div className="mt-4 flex items-center justify-around py-1">
              {SOCIAL_LINKS.map((social) => {
                if (social.isCopy) {
                  return (
                    <button
                      key={social.id}
                      type="button"
                      onClick={() => handleCopyWeChat(social.copyValue)}
                      aria-label="复制微信号"
                      title="点击复制微信"
                      className="p-2.5 touch-manipulation rounded-lg transition-transform duration-200 hover:scale-125 active:scale-95 cursor-pointer relative focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-[#21140a]"
                    >
                      <Image
                        src={social.icon}
                        alt=""
                        width={24}
                        height={24}
                        className="size-6 object-contain dark:drop-shadow-[0_1px_2px_rgba(28,16,6,0.18)]"
                        unoptimized
                      />
                      {copiedWeChat && (
                        <span
                          role="status"
                          aria-live="polite"
                          className="absolute -top-7 left-1/2 -translate-x-1/2 z-30 px-2 py-0.5 rounded text-[0.625rem] font-medium bg-blue-600 dark:bg-[#1f140b] text-white dark:text-[#faf2e6] whitespace-nowrap shadow-sm pointer-events-none"
                        >
                          微信号已复制
                        </span>
                      )}
                    </button>
                  );
                }

                return (
                  <a
                    key={social.id}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`访问 ${social.name}`}
                    title={social.name}
                    className="p-2 min-[370px]:p-2.5 rounded-lg transition-transform duration-200 hover:scale-125 active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-[#21140a]"
                  >
                    <Image
                      src={social.icon}
                      alt=""
                      width={24}
                      height={24}
                      className="size-6 object-contain dark:drop-shadow-[0_1px_2px_rgba(28,16,6,0.18)]"
                      unoptimized
                    />
                  </a>
                );
              })}
            </div>

            {/* 下载简历按钮 */}
            <div className="mt-4">
              <a
                href={SITE_PROFILE.resume.pdfPath}
                download={SITE_PROFILE.resume.downloadFilename}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-stone-900 text-[#faf8f5] hover:bg-stone-800 dark:bg-[#1f140b] dark:text-[#f8f0e4] dark:hover:bg-[#2c1d11] transition-colors text-xs font-medium shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-[#21140a]"
              >
                <Download className="size-3.5" aria-hidden="true" />
                <span>下载简历 (PDF)</span>
              </a>
            </div>
          </motion.div>
        )}
      </ModalShell>
    </>
  );
}
