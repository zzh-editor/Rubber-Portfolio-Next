"use client";

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ChevronLeft, ChevronRight, Minus, Plus, X } from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type Variants,
} from "motion/react";
import { ModalShell } from "@/components/ui/modal-shell";
import { EASE_OUT } from "@/lib/ease";
import { cn } from "@/lib/utils";

export interface LightboxImage {
  id: string;
  src: string;
  thumbnailSrc?: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
}

interface ViewportRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

// 临界阻尼无回弹弹簧：确保展开、切换不同比例图片、关闭归位全程无极且无抖动
const FLIP_OPEN_SPRING = {
  type: "spring",
  stiffness: 360,
  damping: 36,
  mass: 0.7,
} as const;

const FLIP_SWAP_SPRING = {
  type: "spring",
  stiffness: 380,
  damping: 38,
  mass: 0.65,
} as const;

const FLIP_CLOSE_SPRING = {
  type: "spring",
  stiffness: 520,
  damping: 32.5,
  mass: 0.5,
} as const;

type SlideSwap = { direction: number; reduce: boolean };

const slideSwapVariants: Variants = {
  enter: ({ direction, reduce }: SlideSwap) => ({
    opacity: 0,
    x: reduce || direction === 0 ? 0 : direction * 24,
  }),
  visible: ({ reduce }: SlideSwap) => ({
    opacity: 1,
    x: 0,
    transition: {
      duration: reduce ? 0.1 : 0.24,
      ease: EASE_OUT,
    },
  }),
  exit: ({ direction, reduce }: SlideSwap) => ({
    opacity: 0,
    x: reduce || direction === 0 ? 0 : -direction * 24,
    transition: {
      duration: reduce ? 0.08 : 0.18,
      ease: EASE_OUT,
    },
  }),
};

const CONTROL_CLASS =
  "relative inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 cursor-pointer after:content-[''] after:absolute after:-inset-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-30 disabled:cursor-default";

/** 查找画廊中仍位于可视区内的目标缩略图矩形 */
function findThumbRect(photoId: string): ViewportRect | null {
  if (typeof document === "undefined") return null;
  const el = document.querySelector<HTMLElement>(`[data-photo-id="${photoId}"]`);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return null;
  if (r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) {
    return null;
  }
  return { left: r.left, top: r.top, width: r.width, height: r.height };
}

/** 计算舞台容器内等比居中的目标承载框坐标 */
function computeTargetRect(stageRect: DOMRect, imgW: number, imgH: number): ViewportRect {
  const safeW = Math.max(stageRect.width, 120);
  const safeH = Math.max(stageRect.height, 120);
  const w = Math.max(imgW || 4, 1);
  const h = Math.max(imgH || 3, 1);
  const scale = Math.min(safeW / w, safeH / h);
  const targetW = Math.round(w * scale);
  const targetH = Math.round(h * scale);
  return {
    left: stageRect.left + (safeW - targetW) / 2,
    top: stageRect.top + (safeH - targetH) / 2,
    width: targetW,
    height: targetH,
  };
}

/**
 * 基于纯 GPU Transform FLIP 的灯箱状态控制器：
 * 支持缩略图无极展开、切换不同比例图片时的弹簧比例平滑插值，以及关闭时无极缩回对应缩略图。
 */
export function usePhotoLightbox() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [closingId, setClosingId] = useState<string | null>(null);
  const reduce = useReducedMotion() ?? false;

  const openPhoto = useCallback((id: string) => {
    setClosingId(null);
    setActiveId(id);
  }, []);

  const closePhoto = useCallback(() => {
    if (!activeId) return;
    if (reduce) {
      setClosingId(null);
      setActiveId(null);
      return;
    }
    setClosingId(activeId);
    setActiveId(null);
  }, [activeId, reduce]);

  const finishClose = useCallback(() => {
    setClosingId(null);
  }, []);

  const resetPhoto = useCallback(() => {
    setClosingId(null);
    setActiveId(null);
  }, []);

  const selectPhoto = useCallback(
    (id: string | null) => {
      if (id === null) {
        closePhoto();
        return;
      }
      setClosingId(null);
      setActiveId(id);
    },
    [closePhoto]
  );

  return {
    activeId,
    closingId,
    hiddenThumbId: activeId ?? closingId,
    openPhoto,
    closePhoto,
    finishClose,
    resetPhoto,
    selectPhoto,
  };
}

export interface PhotoLightboxProps {
  images: LightboxImage[];
  activeId: string | null;
  closingId?: string | null;
  onSelect: (id: string) => void;
  onClose: () => void;
  onFinishClose?: () => void;
  label?: string;
}

export function PhotoLightbox({
  images,
  activeId,
  closingId = null,
  onSelect,
  onClose,
  onFinishClose,
  label = "照片",
}: PhotoLightboxProps) {
  const displayId = activeId ?? closingId ?? null;
  const isClosing = !activeId && Boolean(closingId);
  const displayIndex = useMemo(
    () => (displayId ? images.findIndex((item) => item.id === displayId) : -1),
    [images, displayId]
  );
  const displayImage = displayIndex >= 0 ? images[displayIndex] : undefined;
  const isVisible = Boolean(displayImage);

  const stageRef = useRef<HTMLDivElement>(null);
  const swipeRef = useRef<{ x: number; y: number } | null>(null);
  const prevOpenIdRef = useRef<string | null>(null);
  const reduce = useReducedMotion() ?? false;

  const [stageBox, setStageBox] = useState<ViewportRect | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [zoomState, setZoomState] = useState<{ id: string | null; zoomed: boolean }>({
    id: null,
    zoomed: false,
  });
  const [swapState, setSwapState] = useState<{ forId: string | null; direction: number }>({
    forId: null,
    direction: 0,
  });

  const zoom = Boolean(displayId && zoomState.id === displayId && zoomState.zoomed);
  const direction = displayId && swapState.forId === displayId ? swapState.direction : 0;

  // GPU 合成层 FLIP 状态：基础尺寸仅在目标切换时赋值，过渡帧全程只动画 tx/ty/sx/sy（零重排、零 Layout Shift）
  const baseW = useMotionValue(320);
  const baseH = useMotionValue(240);
  const tx = useMotionValue(0);
  const ty = useMotionValue(0);
  const sx = useMotionValue(1);
  const sy = useMotionValue(1);
  const boxRadius = useMotionValue(12);
  const boxOpacity = useMotionValue(1);
  const chromeOpacity = useMotionValue(0);
  const panX = useMotionValue(0);
  const panY = useMotionValue(0);

  const boxTransform = useMotionTemplate`translate3d(${tx}px, ${ty}px, 0px) scale(${sx}, ${sy})`;
  const boxBorderRadius = useTransform([boxRadius, sx, sy], ([r, x, y]) => {
    const rx = Number(r) / Math.max(Number(x) || 1, 0.08);
    const ry = Number(r) / Math.max(Number(y) || 1, 0.08);
    return `${rx.toFixed(2)}px / ${ry.toFixed(2)}px`;
  });
  const innerCounterTransform = useTransform([sx, sy], ([x, y]) => {
    const safeX = Math.max(Number(x) || 1, 1e-4);
    const safeY = Math.max(Number(y) || 1, 1e-4);
    const cover = Math.max(safeX, safeY);
    return `scale(${(cover / safeX).toFixed(5)}, ${(cover / safeY).toFixed(5)})`;
  });

  const move = useCallback(
    (dir: -1 | 1) => {
      if (isClosing || displayIndex < 0) return;
      const next = images[displayIndex + dir];
      if (!next) return;
      panX.set(0);
      panY.set(0);
      setZoomState({ id: next.id, zoomed: false });
      setSwapState({ forId: next.id, direction: dir });
      onSelect(next.id);
    },
    [isClosing, displayIndex, images, onSelect, panX, panY]
  );

  // 相邻大图静默预加载，降低左右切图解码延迟
  useEffect(() => {
    if (!activeId || displayIndex < 0 || typeof window === "undefined") return;
    const neighbors = [images[displayIndex - 1], images[displayIndex + 1]];
    for (const item of neighbors) {
      if (!item) continue;
      const loader = new window.Image();
      loader.decoding = "async";
      loader.src = item.src;
    }
  }, [activeId, displayIndex, images]);

  // 实时跟踪舞台区域宽高
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !isVisible) return;
    const measure = () => {
      const r = stage.getBoundingClientRect();
      setStageBox({ left: r.left, top: r.top, width: r.width, height: r.height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    return () => ro.disconnect();
  }, [isVisible]);

  // 窗口尺寸变化时在稳态下无动画修正承载框坐标
  useLayoutEffect(() => {
    if (!displayImage || isClosing || !stageBox || prevOpenIdRef.current !== displayImage.id) {
      return;
    }
    const target = computeTargetRect(
      new DOMRect(stageBox.left, stageBox.top, stageBox.width, stageBox.height),
      displayImage.width,
      displayImage.height
    );
    baseW.jump(target.width);
    baseH.jump(target.height);
    tx.jump(target.left);
    ty.jump(target.top);
    sx.jump(1);
    sy.jump(1);
  }, [stageBox, displayImage, isClosing, baseW, baseH, tx, ty, sx, sy]);

  // 切图或缩放切换时复位平移量
  useLayoutEffect(() => {
    panX.set(0);
    panY.set(0);
    swipeRef.current = null;
  }, [displayId, zoom, panX, panY]);

  const panBounds = useMemo(() => {
    if (!displayImage || !stageBox) return { x: 0, y: 0 };
    const target = computeTargetRect(
      new DOMRect(stageBox.left, stageBox.top, stageBox.width, stageBox.height),
      displayImage.width,
      displayImage.height
    );
    return {
      x: Math.max(0, target.width / 2),
      y: Math.max(0, target.height / 2),
    };
  }, [displayImage, stageBox]);

  // 核心 FLIP 生命周期：打开展开、切换不同比例图片平滑变形、关闭无极归位
  useLayoutEffect(() => {
    if (!isVisible || !displayImage) {
      prevOpenIdRef.current = null;
      return;
    }

    const stage = stageRef.current;
    if (!stage) return;

    // 1. 关闭归位态：滚动确保目标缩略图位于可视区，再由当前实时屏幕矩阵飞回缩略图
    if (isClosing) {
      let cancelled = false;
      const thumbEl = document.querySelector<HTMLElement>(`[data-photo-id="${displayImage.id}"]`);
      thumbEl?.scrollIntoView({ block: "nearest", behavior: "instant" });
      const destRect = findThumbRect(displayImage.id);

      const curL = tx.get();
      const curT = ty.get();
      const bw = Math.max(baseW.get(), 1);
      const bh = Math.max(baseH.get(), 1);
      const curW = bw * sx.get();
      const curH = bh * sy.get();

      const dest = destRect ?? {
        left: curL + curW * 0.06,
        top: curT + curH * 0.06,
        width: curW * 0.88,
        height: curH * 0.88,
      };

      if (reduce) {
        chromeOpacity.jump(0);
        boxOpacity.jump(0);
        prevOpenIdRef.current = null;
        onFinishClose?.();
        return;
      }

      const anims = [
        animate(chromeOpacity, 0, { duration: 0.22, ease: EASE_OUT }),
        animate(tx, dest.left, FLIP_CLOSE_SPRING),
        animate(ty, dest.top, FLIP_CLOSE_SPRING),
        animate(sx, dest.width / bw, FLIP_CLOSE_SPRING),
        animate(sy, dest.height / bh, FLIP_CLOSE_SPRING),
        animate(boxRadius, destRect ? 8 : 16, FLIP_CLOSE_SPRING),
      ];
      if (!destRect) {
        anims.push(animate(boxOpacity, 0, { duration: 0.2, ease: EASE_OUT }));
      }

      void Promise.all(anims.map((a) => a.finished)).then(() => {
        if (cancelled) return;
        prevOpenIdRef.current = null;
        onFinishClose?.();
      });

      return () => {
        cancelled = true;
        anims.forEach((a) => a.stop());
      };
    }

    const stageRect = stage.getBoundingClientRect();
    const target = computeTargetRect(stageRect, displayImage.width, displayImage.height);
    const targetW = Math.max(target.width, 1);
    const targetH = Math.max(target.height, 1);
    const wasOpenId = prevOpenIdRef.current;
    prevOpenIdRef.current = displayImage.id;

    // 2A. 首次打开：从对应缩略图无极放大飞入中央舞台
    if (wasOpenId === null) {
      const thumbRect = findThumbRect(displayImage.id);
      const start = thumbRect ?? {
        left: target.left + targetW * 0.05,
        top: target.top + targetH * 0.05,
        width: targetW * 0.9,
        height: targetH * 0.9,
      };
      baseW.jump(targetW);
      baseH.jump(targetH);
      tx.jump(start.left);
      ty.jump(start.top);
      sx.jump(start.width / targetW);
      sy.jump(start.height / targetH);
      boxRadius.jump(thumbRect ? 8 : 12);
      boxOpacity.jump(thumbRect ? 1 : 0);
      chromeOpacity.jump(0);

      if (reduce) {
        tx.jump(target.left);
        ty.jump(target.top);
        sx.jump(1);
        sy.jump(1);
        boxRadius.jump(12);
        boxOpacity.jump(1);
        chromeOpacity.jump(1);
        return;
      }

      const anims = [
        animate(chromeOpacity, 1, { duration: 0.24, ease: EASE_OUT }),
        animate(boxOpacity, 1, { duration: 0.16, ease: EASE_OUT }),
        animate(tx, target.left, FLIP_OPEN_SPRING),
        animate(ty, target.top, FLIP_OPEN_SPRING),
        animate(sx, 1, FLIP_OPEN_SPRING),
        animate(sy, 1, FLIP_OPEN_SPRING),
        animate(boxRadius, 12, FLIP_OPEN_SPRING),
      ];
      return () => {
        anims.forEach((a) => a.stop());
      };
    }

    // 2B. 灯箱内左右切换不同比例图片：捕获当前实时屏幕宽高比，弹簧无极形变至新比例
    if (wasOpenId !== displayImage.id) {
      if (reduce) {
        baseW.jump(targetW);
        baseH.jump(targetH);
        tx.jump(target.left);
        ty.jump(target.top);
        sx.jump(1);
        sy.jump(1);
        return;
      }
      const curL = tx.get();
      const curT = ty.get();
      const curW = baseW.get() * sx.get();
      const curH = baseH.get() * sy.get();
      baseW.jump(targetW);
      baseH.jump(targetH);
      tx.jump(curL);
      ty.jump(curT);
      sx.jump(curW / targetW);
      sy.jump(curH / targetH);

      const anims = [
        animate(tx, target.left, FLIP_SWAP_SPRING),
        animate(ty, target.top, FLIP_SWAP_SPRING),
        animate(sx, 1, FLIP_SWAP_SPRING),
        animate(sy, 1, FLIP_SWAP_SPRING),
        animate(boxRadius, 12, FLIP_SWAP_SPRING),
      ];
      return () => {
        anims.forEach((a) => a.stop());
      };
    }
  }, [
    isVisible,
    isClosing,
    displayImage,
    reduce,
    onFinishClose,
    baseW,
    baseH,
    tx,
    ty,
    sx,
    sy,
    boxRadius,
    boxOpacity,
    chromeOpacity,
  ]);

  // 全局左右方向键监听：进入灯箱即可直接按方向键切换照片
  useEffect(() => {
    if (!activeId || isClosing) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        return;
      }
      if (
        event.target instanceof Element &&
        event.target.closest('input, textarea, select, [contenteditable="true"]')
      ) {
        return;
      }
      if (zoom && event.target instanceof Element && event.target.hasAttribute("data-zoom-pan")) {
        return;
      }
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeId, isClosing, zoom, move]);

  const isFailed = displayImage ? failedSrc === displayImage.src : false;

  return (
    <ModalShell
      open={isVisible}
      onRequestClose={onClose}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
          onFinishClose?.();
        }
      }}
      ariaLabel={label}
      pauseBackgroundMedia
      className="fixed inset-0 m-0 h-dvh w-screen max-h-none max-w-none border-0 bg-transparent p-0 overflow-hidden text-white select-none backdrop:bg-transparent"
      onPointerDownCapture={(event) => {
        const target = event.target;
        if (
          target instanceof Element &&
          !target.closest("button, a, input, select, textarea, [data-lightbox-content]")
        ) {
          event.preventDefault();
          onClose();
        }
      }}
    >
      {isVisible && displayImage && (
        <>
          {/* 不透明纯黑遮罩层（随打开/关闭柔和渐显渐隐，稳态 100% 不透明零穿帮） */}
          <motion.div
            aria-hidden="true"
            onClick={onClose}
            style={{ opacity: chromeOpacity }}
            className="fixed inset-0 bg-neutral-950"
          />

          {/* 顶部页码、透明舞台测量盒、缩放钮与底部栏 */}
          <div className={cn("pointer-events-none fixed inset-3 sm:inset-6 z-10", isClosing && "pointer-events-none")}>
            <div className="flex h-full flex-col pointer-events-auto">
              <motion.div
                data-lightbox-content=""
                style={{ opacity: chromeOpacity }}
                className="relative z-10 flex items-center justify-between gap-3 pb-3"
              >
                <span
                  aria-live="polite"
                  className="inline-block min-w-[9ch] text-left text-xs font-mono tabular-nums"
                >
                  {Math.max(1, displayIndex + 1)} / {images.length}
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="关闭大图"
                  className={CONTROL_CLASS}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </motion.div>

              <div
                ref={stageRef}
                className="relative flex min-h-0 flex-1 items-center justify-center pointer-events-none"
              >
                <motion.button
                  type="button"
                  data-zoom-pan=""
                  aria-label={zoom ? "还原缩放" : "放大图片"}
                  aria-pressed={zoom}
                  style={{ opacity: chromeOpacity }}
                  onKeyDown={(event) => {
                    if (!zoom) return;
                    const dx =
                      event.key === "ArrowLeft" ? -40 : event.key === "ArrowRight" ? 40 : 0;
                    const dy =
                      event.key === "ArrowUp" ? -40 : event.key === "ArrowDown" ? 40 : 0;
                    if (!dx && !dy) return;
                    event.preventDefault();
                    event.stopPropagation();
                    panX.set(Math.max(-panBounds.x, Math.min(panBounds.x, panX.get() + dx)));
                    panY.set(Math.max(-panBounds.y, Math.min(panBounds.y, panY.get() + dy)));
                  }}
                  onClick={() => {
                    panX.set(0);
                    panY.set(0);
                    setZoomState({ id: displayImage.id, zoomed: !zoom });
                  }}
                  className={cn(CONTROL_CLASS, "pointer-events-auto absolute bottom-0 right-0 z-20")}
                >
                  {zoom ? <Minus size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
                </motion.button>
              </div>

              <motion.div
                data-lightbox-content=""
                style={{ opacity: chromeOpacity }}
                className="relative z-10 flex items-center justify-between gap-3 pt-3"
              >
                <button
                  type="button"
                  aria-label="上一张"
                  disabled={displayIndex <= 0}
                  onClick={() => move(-1)}
                  className={CONTROL_CLASS}
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <div aria-live="polite" className="min-w-0 truncate text-center text-sm">
                  {displayImage.caption ?? displayImage.alt}
                </div>
                <button
                  type="button"
                  aria-label="下一张"
                  disabled={displayIndex < 0 || displayIndex >= images.length - 1}
                  onClick={() => move(1)}
                  className={CONTROL_CLASS}
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </motion.div>
            </div>
          </div>

          {/* 浮动 FLIP 图片承载框：纯 GPU transform 弹簧比例形变 + 反向等比防拉伸 + 方向微滑淡入淡出 */}
          <motion.div
            data-lightbox-content=""
            style={{
              position: "fixed",
              left: 0,
              top: 0,
              width: baseW,
              height: baseH,
              transform: boxTransform,
              transformOrigin: "0 0",
              borderRadius: boxBorderRadius,
              opacity: boxOpacity,
              willChange: "transform",
              overflow: "hidden",
              zIndex: 5,
            }}
            className={cn("select-none shadow-2xl", isClosing && "pointer-events-none")}
          >
            <motion.div
              style={{ transform: innerCounterTransform }}
              className="absolute inset-0 origin-center"
            >
              <AnimatePresence initial={false} custom={{ direction, reduce }}>
                <motion.div
                  key={displayImage.id}
                  custom={{ direction, reduce }}
                  variants={slideSwapVariants}
                  initial={direction === 0 ? false : "enter"}
                  animate="visible"
                  exit="exit"
                  className="absolute inset-0"
                >
                  {displayImage.thumbnailSrc && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={displayImage.thumbnailSrc}
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      className="absolute inset-0 block size-full object-cover select-none"
                    />
                  )}
                  <motion.img
                    src={displayImage.src}
                    alt={displayImage.alt}
                    width={displayImage.width}
                    height={displayImage.height}
                    draggable={false}
                    onError={() => setFailedSrc(displayImage.src)}
                    drag
                    dragListener={zoom}
                    dragConstraints={{
                      left: -panBounds.x,
                      right: panBounds.x,
                      top: -panBounds.y,
                      bottom: panBounds.y,
                    }}
                    dragElastic={0.08}
                    dragMomentum={false}
                    animate={{ scale: zoom ? 2 : 1 }}
                    transition={reduce ? { duration: 0 } : { duration: 0.24, ease: EASE_OUT }}
                    onPointerDown={(event) => {
                      event.preventDefault();
                      if (!zoom && event.isPrimary) {
                        swipeRef.current = { x: event.clientX, y: event.clientY };
                      }
                    }}
                    onPointerUp={(event) => {
                      const start = swipeRef.current;
                      swipeRef.current = null;
                      if (!start || zoom) return;
                      const dx = event.clientX - start.x;
                      const dy = event.clientY - start.y;
                      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
                        move(dx < 0 ? 1 : -1);
                      }
                    }}
                    onPointerCancel={() => {
                      swipeRef.current = null;
                    }}
                    className="relative block size-full object-cover select-none"
                    style={{
                      x: panX,
                      y: panY,
                      touchAction: zoom ? "none" : "pan-y",
                      cursor: zoom ? "grab" : undefined,
                    }}
                  />
                  {isFailed && (
                    <p
                      role="status"
                      className="absolute inset-0 flex items-center justify-center bg-neutral-900 p-4 text-center text-sm text-white"
                    >
                      无法加载该图片。
                    </p>
                  )}
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </motion.div>
        </>
      )}
    </ModalShell>
  );
}
