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
import { setThemeColorOverride } from "@/lib/theme";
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

interface PointerSample {
  x: number;
  y: number;
}

interface GestureState {
  mode: "idle" | "pending" | "swipe" | "pan" | "pinch";
  startX: number;
  startY: number;
  startTime: number;
  lastX: number;
  lastTime: number;
  velocityX: number;
  startPanX: number;
  startPanY: number;
  startedOnImage: boolean;
  pinchStartDist: number;
  pinchStartMidX: number;
  pinchStartMidY: number;
  pinchStartScale: number;
  pinchStartPanX: number;
  pinchStartPanY: number;
  didPinch: boolean;
}

const MIN_PINCH_SCALE = 0.85;
const MAX_ZOOM_SCALE = 4;
const BUTTON_ZOOM_SCALE = 2;
const SWIPE_START_PX = 10;
const SWIPE_COMMIT_PX = 50;
const SWIPE_COMMIT_VELOCITY = 0.35;
const TAP_MAX_MOVE_PX = 10;
const DOUBLE_TAP_MS = 280;
const DOUBLE_TAP_DIST_PX = 24;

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

const SWIPE_SNAP_SPRING = {
  type: "spring",
  stiffness: 420,
  damping: 36,
  mass: 0.6,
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

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function createInitialGestureState(): GestureState {
  return {
    mode: "idle",
    startX: 0,
    startY: 0,
    startTime: 0,
    lastX: 0,
    lastTime: 0,
    velocityX: 0,
    startPanX: 0,
    startPanY: 0,
    startedOnImage: false,
    pinchStartDist: 1,
    pinchStartMidX: 0,
    pinchStartMidY: 0,
    pinchStartScale: 1,
    pinchStartPanX: 0,
    pinchStartPanY: 0,
    didPinch: false,
  };
}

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

function getTwoPointerMetrics(pointers: Map<number, PointerSample>) {
  const values = Array.from(pointers.values());
  const a = values[0];
  const b = values[1];
  return {
    dist: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
    midX: (a.x + b.x) / 2,
    midY: (a.y + b.y) / 2,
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
  const imageContentRef = useRef<HTMLDivElement>(null);
  const prevOpenIdRef = useRef<string | null>(null);
  const pointersRef = useRef<Map<number, PointerSample>>(new Map());
  const gestureRef = useRef<GestureState>(createInitialGestureState());
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const reduce = useReducedMotion() ?? false;

  const [stageBox, setStageBox] = useState<ViewportRect | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [zoomState, setZoomState] = useState<{
    id: string | null;
    zoomed: boolean;
    pinching: boolean;
  }>({
    id: null,
    zoomed: false,
    pinching: false,
  });
  const [swapState, setSwapState] = useState<{ forId: string | null; direction: number }>({
    forId: null,
    direction: 0,
  });

  const isZoomed = Boolean(
    activeId && !isClosing && zoomState.id === activeId && zoomState.zoomed
  );
  const isPinching = Boolean(
    activeId && !isClosing && zoomState.id === activeId && zoomState.pinching
  );
  const direction = displayId && swapState.forId === displayId ? swapState.direction : 0;

  // GPU 合成层 FLIP 状态：基础尺寸仅在目标切换时赋值，过渡帧全程只动画 transform
  const baseW = useMotionValue(320);
  const baseH = useMotionValue(240);
  const tx = useMotionValue(0);
  const ty = useMotionValue(0);
  const swipeX = useMotionValue(0);
  const sx = useMotionValue(1);
  const sy = useMotionValue(1);
  const boxRadius = useMotionValue(12);
  const boxOpacity = useMotionValue(1);
  const chromeOpacity = useMotionValue(0);
  const panX = useMotionValue(0);
  const panY = useMotionValue(0);
  const zoomScale = useMotionValue(1);

  const combinedTx = useTransform([tx, swipeX], ([x, dx]) => Number(x) + Number(dx));
  const boxTransform = useMotionTemplate`translate3d(${combinedTx}px, ${ty}px, 0px) scale(${sx}, ${sy})`;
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

  // 全屏暗色灯箱打开期间同步 Safari 状态栏与地址栏为纯黑
  useEffect(() => {
    if (isVisible && !isClosing) {
      setThemeColorOverride("#0a0a0a");
      return () => {
        setThemeColorOverride(null);
      };
    }
    setThemeColorOverride(null);
  }, [isVisible, isClosing]);

  const getPanBounds = useCallback(
    (scale: number) => {
      if (!displayImage) return { x: 0, y: 0 };
      const viewportW = typeof window !== "undefined" ? window.innerWidth : 390;
      const viewportH = typeof window !== "undefined" ? window.innerHeight : 844;
      const stageW = stageBox?.width ?? viewportW;
      const stageH = stageBox?.height ?? viewportH;
      const target = computeTargetRect(
        new DOMRect(stageBox?.left ?? 0, stageBox?.top ?? 0, stageW, stageH),
        displayImage.width,
        displayImage.height
      );
      return {
        x: Math.max(0, (target.width * scale - stageW) / 2),
        y: Math.max(0, (target.height * scale - stageH) / 2),
      };
    },
    [displayImage, stageBox]
  );

  const getImageCenter = useCallback(() => {
    if (displayImage && stageBox) {
      const target = computeTargetRect(
        new DOMRect(stageBox.left, stageBox.top, stageBox.width, stageBox.height),
        displayImage.width,
        displayImage.height
      );
      return {
        x: target.left + target.width / 2,
        y: target.top + target.height / 2,
      };
    }
    return {
      x: tx.get() + baseW.get() / 2,
      y: ty.get() + baseH.get() / 2,
    };
  }, [displayImage, stageBox, tx, ty, baseW, baseH]);

  const animateZoomTo = useCallback(
    (nextScale: number, anchorX?: number, anchorY?: number) => {
      const clampedScale = clamp(nextScale, 1, MAX_ZOOM_SCALE);
      let nextPanX = 0;
      let nextPanY = 0;

      if (clampedScale > 1.02) {
        const curScale = Math.max(zoomScale.get(), 0.01);
        const curPanX = panX.get();
        const curPanY = panY.get();
        const bounds = getPanBounds(clampedScale);

        if (anchorX !== undefined && anchorY !== undefined) {
          const center = getImageCenter();
          const dx = anchorX - center.x;
          const dy = anchorY - center.y;
          nextPanX = dx - (dx - curPanX) * (clampedScale / curScale);
          nextPanY = dy - (dy - curPanY) * (clampedScale / curScale);
        } else {
          nextPanX = curPanX * (clampedScale / curScale);
          nextPanY = curPanY * (clampedScale / curScale);
        }
        nextPanX = clamp(nextPanX, -bounds.x, bounds.x);
        nextPanY = clamp(nextPanY, -bounds.y, bounds.y);
      }

      setZoomState({ id: displayId, zoomed: clampedScale > 1.02, pinching: false });

      if (reduce) {
        zoomScale.jump(clampedScale);
        panX.jump(nextPanX);
        panY.jump(nextPanY);
        return;
      }

      const opts = { duration: 0.24, ease: EASE_OUT } as const;
      animate(zoomScale, clampedScale, opts);
      animate(panX, nextPanX, opts);
      animate(panY, nextPanY, opts);
    },
    [displayId, getImageCenter, getPanBounds, panX, panY, reduce, zoomScale]
  );

  const resetGestureMotionValues = useCallback(() => {
    pointersRef.current.clear();
    gestureRef.current = createInitialGestureState();
    swipeX.jump(0);
    panX.jump(0);
    panY.jump(0);
    zoomScale.jump(1);
  }, [panX, panY, swipeX, zoomScale]);

  const move = useCallback(
    (dir: -1 | 1) => {
      if (isClosing || displayIndex < 0) return;
      const next = images[displayIndex + dir];
      if (!next) return;
      resetGestureMotionValues();
      setZoomState({ id: next.id, zoomed: false, pinching: false });
      setSwapState({ forId: next.id, direction: dir });
      onSelect(next.id);
    },
    [isClosing, displayIndex, images, onSelect, resetGestureMotionValues]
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

  // 窗口尺寸变化时在稳态下无动画修正承载框坐标并夹紧平移量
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
    const scale = zoomScale.get();
    const bounds = getPanBounds(scale);
    panX.jump(clamp(panX.get(), -bounds.x, bounds.x));
    panY.jump(clamp(panY.get(), -bounds.y, bounds.y));
  }, [stageBox, displayImage, isClosing, baseW, baseH, tx, ty, sx, sy, zoomScale, getPanBounds, panX, panY]);

  // 切图时复位缩放与滑屏偏移（isZoomed/isPinching 已随 activeId 自动归位）
  useLayoutEffect(() => {
    resetGestureMotionValues();
  }, [displayId, resetGestureMotionValues]);

  // 核心 FLIP 生命周期：打开展开、切换不同比例图片平滑变形、关闭无极归位
  useLayoutEffect(() => {
    if (!isVisible || !displayImage) {
      prevOpenIdRef.current = null;
      return;
    }

    const stage = stageRef.current;
    if (!stage) return;

    // 1. 关闭归位态：滚动确保目标缩略图位于可视区，同时把缩放/平移/滑屏复位并飞回缩略图
    if (isClosing) {
      let cancelled = false;
      pointersRef.current.clear();
      gestureRef.current = createInitialGestureState();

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
        swipeX.jump(0);
        panX.jump(0);
        panY.jump(0);
        zoomScale.jump(1);
        chromeOpacity.jump(0);
        boxOpacity.jump(0);
        prevOpenIdRef.current = null;
        onFinishClose?.();
        return;
      }

      const anims = [
        animate(chromeOpacity, 0, { duration: 0.22, ease: EASE_OUT }),
        animate(swipeX, 0, FLIP_CLOSE_SPRING),
        animate(panX, 0, FLIP_CLOSE_SPRING),
        animate(panY, 0, FLIP_CLOSE_SPRING),
        animate(zoomScale, 1, FLIP_CLOSE_SPRING),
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
      swipeX.jump(0);
      panX.jump(0);
      panY.jump(0);
      zoomScale.jump(1);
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
    swipeX,
    sx,
    sy,
    panX,
    panY,
    zoomScale,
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
      if (isZoomed && event.target instanceof Element && event.target.hasAttribute("data-zoom-pan")) {
        return;
      }
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeId, isClosing, isZoomed, move]);

  const isPointInImage = useCallback((clientX: number, clientY: number) => {
    const el = imageContentRef.current;
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
  }, []);

  const handleSurfacePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (isClosing) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (
      event.target instanceof Element &&
      event.target.closest("[data-lightbox-chrome], button, a, input, select, textarea")
    ) {
      return;
    }

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // 某些合成事件不支持 pointer capture
    }

    const pointers = pointersRef.current;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const g = gestureRef.current;

    if (pointers.size === 2) {
      const { dist, midX, midY } = getTwoPointerMetrics(pointers);
      swipeX.jump(0);
      g.mode = "pinch";
      g.didPinch = true;
      g.pinchStartDist = dist;
      g.pinchStartMidX = midX;
      g.pinchStartMidY = midY;
      g.pinchStartScale = zoomScale.get();
      g.pinchStartPanX = panX.get();
      g.pinchStartPanY = panY.get();
      setZoomState((prev) => ({
        id: displayId,
        zoomed: prev.id === displayId ? prev.zoomed : false,
        pinching: true,
      }));
      return;
    }

    if (pointers.size === 1) {
      const now = performance.now();
      const targetInImage =
        event.target instanceof Element && Boolean(event.target.closest("[data-lightbox-image]"));
      g.mode = "pending";
      g.startX = event.clientX;
      g.startY = event.clientY;
      g.startTime = now;
      g.lastX = event.clientX;
      g.lastTime = now;
      g.velocityX = 0;
      g.startPanX = panX.get();
      g.startPanY = panY.get();
      g.startedOnImage = targetInImage || isPointInImage(event.clientX, event.clientY);
      g.didPinch = false;
    }
  };

  const handleSurfacePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (isClosing) return;
    const pointers = pointersRef.current;
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const g = gestureRef.current;

    if (pointers.size >= 2) {
      if (g.mode !== "pinch") {
        const { dist, midX, midY } = getTwoPointerMetrics(pointers);
        g.mode = "pinch";
        g.didPinch = true;
        g.pinchStartDist = dist;
        g.pinchStartMidX = midX;
        g.pinchStartMidY = midY;
        g.pinchStartScale = zoomScale.get();
        g.pinchStartPanX = panX.get();
        g.pinchStartPanY = panY.get();
      }
      const { dist, midX, midY } = getTwoPointerMetrics(pointers);
      const nextScale = clamp(
        g.pinchStartScale * (dist / g.pinchStartDist),
        MIN_PINCH_SCALE,
        MAX_ZOOM_SCALE
      );
      const center = getImageCenter();
      const dx0 = g.pinchStartMidX - center.x;
      const dy0 = g.pinchStartMidY - center.y;
      const dx1 = midX - center.x;
      const dy1 = midY - center.y;
      const ratio = nextScale / Math.max(g.pinchStartScale, 0.01);
      const rawPanX = dx1 - (dx0 - g.pinchStartPanX) * ratio;
      const rawPanY = dy1 - (dy0 - g.pinchStartPanY) * ratio;
      const bounds = getPanBounds(nextScale);

      zoomScale.jump(nextScale);
      panX.jump(clamp(rawPanX, -bounds.x, bounds.x));
      panY.jump(clamp(rawPanY, -bounds.y, bounds.y));
      setZoomState({ id: displayId, zoomed: nextScale > 1.02, pinching: true });
      return;
    }

    const dx = event.clientX - g.startX;
    const dy = event.clientY - g.startY;
    const now = performance.now();
    const dt = now - g.lastTime;
    if (dt > 0) {
      g.velocityX = (event.clientX - g.lastX) / dt;
      g.lastX = event.clientX;
      g.lastTime = now;
    }

    if (g.mode === "pending") {
      const dist = Math.hypot(dx, dy);
      if (zoomScale.get() > 1.02) {
        if (dist > 4) {
          g.mode = "pan";
        }
      } else if (Math.abs(dx) > SWIPE_START_PX && Math.abs(dx) > Math.abs(dy) * 1.15) {
        g.mode = "swipe";
      } else if (dist > SWIPE_START_PX * 1.5 && Math.abs(dy) > Math.abs(dx) * 1.5) {
        // 垂直大幅拖动不触发切图也不误关灯箱
        g.mode = "idle";
      }
    }

    if (g.mode === "pan") {
      const bounds = getPanBounds(zoomScale.get());
      panX.jump(clamp(g.startPanX + dx, -bounds.x, bounds.x));
      panY.jump(clamp(g.startPanY + dy, -bounds.y, bounds.y));
      return;
    }

    if (g.mode === "swipe") {
      const atFirst = displayIndex <= 0 && dx > 0;
      const atLast = displayIndex >= images.length - 1 && dx < 0;
      const damp = atFirst || atLast ? 0.35 : 1;
      swipeX.jump(dx * damp);
    }
  };

  const handleSurfacePointerEnd = (
    event: React.PointerEvent<HTMLDivElement>,
    cancelled: boolean
  ) => {
    const pointers = pointersRef.current;
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);

    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // 忽略释放异常
    }

    const g = gestureRef.current;

    // 双指松开其中一指后若仍处于放大态，无缝转入单指平移
    if (pointers.size === 1) {
      const remaining = Array.from(pointers.values())[0];
      const curScale = zoomScale.get();
      if (curScale < 1.05) {
        setZoomState({ id: displayId, zoomed: curScale > 1.02, pinching: false });
      }
      g.mode = curScale > 1.02 ? "pan" : "idle";
      g.startX = remaining.x;
      g.startY = remaining.y;
      g.lastX = remaining.x;
      g.lastTime = performance.now();
      g.startPanX = panX.get();
      g.startPanY = panY.get();
      return;
    }

    if (pointers.size > 1) return;

    const endMode = g.mode;
    const dx = event.clientX - g.startX;
    const dy = event.clientY - g.startY;
    const totalMove = Math.hypot(dx, dy);
    const velocityX = g.velocityX;
    const startedOnImage = g.startedOnImage;
    const didPinch = g.didPinch;
    g.mode = "idle";
    g.didPinch = false;

    if (isClosing) return;

    if (didPinch || endMode === "pinch") {
      const curScale = zoomScale.get();
      setZoomState({ id: displayId, zoomed: curScale >= 1.05, pinching: false });
      if (curScale < 1.05) {
        animateZoomTo(1);
      } else {
        const bounds = getPanBounds(curScale);
        const clampedX = clamp(panX.get(), -bounds.x, bounds.x);
        const clampedY = clamp(panY.get(), -bounds.y, bounds.y);
        if (reduce) {
          panX.jump(clampedX);
          panY.jump(clampedY);
        } else {
          animate(panX, clampedX, { duration: 0.18, ease: EASE_OUT });
          animate(panY, clampedY, { duration: 0.18, ease: EASE_OUT });
        }
      }
      return;
    }

    if (endMode === "swipe") {
      if (!cancelled) {
        const canPrev = displayIndex > 0;
        const canNext = displayIndex >= 0 && displayIndex < images.length - 1;
        if ((dx < -SWIPE_COMMIT_PX || velocityX < -SWIPE_COMMIT_VELOCITY) && canNext) {
          move(1);
          return;
        }
        if ((dx > SWIPE_COMMIT_PX || velocityX > SWIPE_COMMIT_VELOCITY) && canPrev) {
          move(-1);
          return;
        }
      }
      if (reduce) {
        swipeX.jump(0);
      } else {
        animate(swipeX, 0, SWIPE_SNAP_SPRING);
      }
      return;
    }

    if (endMode === "pan" || cancelled) {
      return;
    }

    if (endMode === "pending" && totalMove < TAP_MAX_MOVE_PX) {
      if (startedOnImage || isPointInImage(event.clientX, event.clientY)) {
        const now = performance.now();
        const prev = lastTapRef.current;
        if (
          prev &&
          now - prev.time < DOUBLE_TAP_MS &&
          Math.hypot(event.clientX - prev.x, event.clientY - prev.y) < DOUBLE_TAP_DIST_PX
        ) {
          lastTapRef.current = null;
          if (zoomScale.get() > 1.02) {
            animateZoomTo(1);
          } else {
            animateZoomTo(BUTTON_ZOOM_SCALE, event.clientX, event.clientY);
          }
        } else {
          lastTapRef.current = { time: now, x: event.clientX, y: event.clientY };
        }
        return;
      }

      lastTapRef.current = null;
      onClose();
    }
  };

  const isFailed = displayImage ? failedSrc === displayImage.src : false;
  const allowOverflow = (isZoomed || isPinching) && !isClosing;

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
      className="fixed inset-0 m-0 h-full w-full max-h-none max-w-none border-0 bg-transparent p-0 overflow-hidden text-white select-none backdrop:bg-transparent"
    >
      {isVisible && displayImage && (
        <>
          {/* 全屏手势层：统一接管黑边关闭、单指滑屏、放大平移、双指缩放与双击缩放 */}
          <div
            onPointerDown={handleSurfacePointerDown}
            onPointerMove={handleSurfacePointerMove}
            onPointerUp={(e) => handleSurfacePointerEnd(e, false)}
            onPointerCancel={(e) => handleSurfacePointerEnd(e, true)}
            style={{ touchAction: "none" }}
            className={cn(
              "fixed inset-0 z-[4] select-none",
              isZoomed ? "cursor-grab active:cursor-grabbing" : "cursor-default"
            )}
          >
            {/* 不透明纯黑遮罩层（随打开/关闭柔和渐显渐隐，稳态 100% 不透明零穿帮） */}
            <motion.div
              aria-hidden="true"
              style={{ opacity: chromeOpacity }}
              className="fixed inset-0 bg-neutral-950 pointer-events-none"
            />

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
                borderRadius: allowOverflow ? 0 : boxBorderRadius,
                opacity: boxOpacity,
                willChange: "transform",
                overflow: allowOverflow ? "visible" : "hidden",
                zIndex: 5,
              }}
              className={cn(
                "select-none",
                !allowOverflow && "shadow-2xl",
                isClosing && "pointer-events-none"
              )}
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
                    <motion.div
                      ref={imageContentRef}
                      data-lightbox-image=""
                      style={{
                        x: panX,
                        y: panY,
                        scale: zoomScale,
                        transformOrigin: "center center",
                        willChange: "transform",
                      }}
                      className="relative size-full"
                    >
                      {displayImage.thumbnailSrc && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={displayImage.thumbnailSrc}
                          alt=""
                          aria-hidden="true"
                          draggable={false}
                          className="absolute inset-0 block size-full object-cover select-none pointer-events-none"
                        />
                      )}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={displayImage.src}
                        alt={displayImage.alt}
                        width={displayImage.width}
                        height={displayImage.height}
                        draggable={false}
                        onError={() => setFailedSrc(displayImage.src)}
                        className="relative block size-full object-cover select-none pointer-events-none"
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
                  </motion.div>
                </AnimatePresence>
              </motion.div>
            </motion.div>
          </div>

          {/* 顶部页码、透明舞台测量盒、缩放钮与底部栏（外层 pointer-events-none，仅交互按钮拦截事件） */}
          <div
            className={cn(
              "pointer-events-none fixed top-[max(0.75rem,env(safe-area-inset-top))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] right-[max(0.75rem,env(safe-area-inset-right))] sm:inset-6 z-10",
              isClosing && "pointer-events-none"
            )}
          >
            <div className="flex h-full flex-col pointer-events-none">
              <motion.div
                style={{ opacity: chromeOpacity }}
                className="relative z-10 flex items-center justify-between gap-3 pb-3 pointer-events-none"
              >
                <span
                  aria-live="polite"
                  className="inline-block min-w-[9ch] text-left text-xs font-mono tabular-nums"
                >
                  {Math.max(1, displayIndex + 1)} / {images.length}
                </span>
                <button
                  type="button"
                  data-lightbox-chrome=""
                  onClick={onClose}
                  aria-label="关闭大图"
                  className={cn(CONTROL_CLASS, "pointer-events-auto")}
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
                  data-lightbox-chrome=""
                  data-zoom-pan=""
                  aria-label={isZoomed ? "还原缩放" : "放大图片"}
                  aria-pressed={isZoomed}
                  style={{ opacity: chromeOpacity }}
                  onKeyDown={(event) => {
                    if (!isZoomed) return;
                    const dx =
                      event.key === "ArrowLeft" ? -40 : event.key === "ArrowRight" ? 40 : 0;
                    const dy =
                      event.key === "ArrowUp" ? -40 : event.key === "ArrowDown" ? 40 : 0;
                    if (!dx && !dy) return;
                    event.preventDefault();
                    event.stopPropagation();
                    const bounds = getPanBounds(zoomScale.get());
                    panX.set(clamp(panX.get() + dx, -bounds.x, bounds.x));
                    panY.set(clamp(panY.get() + dy, -bounds.y, bounds.y));
                  }}
                  onClick={() => {
                    if (isZoomed) {
                      animateZoomTo(1);
                    } else {
                      animateZoomTo(BUTTON_ZOOM_SCALE);
                    }
                  }}
                  className={cn(CONTROL_CLASS, "pointer-events-auto absolute bottom-0 right-0 z-20")}
                >
                  {isZoomed ? (
                    <Minus size={18} aria-hidden="true" />
                  ) : (
                    <Plus size={18} aria-hidden="true" />
                  )}
                </motion.button>
              </div>

              <motion.div
                style={{ opacity: chromeOpacity }}
                className="relative z-10 flex items-center justify-between gap-3 pt-3 pointer-events-none"
              >
                <button
                  type="button"
                  data-lightbox-chrome=""
                  aria-label="上一张"
                  disabled={displayIndex <= 0}
                  onClick={() => move(-1)}
                  className={cn(CONTROL_CLASS, "pointer-events-auto")}
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <div aria-live="polite" className="min-w-0 truncate text-center text-sm">
                  {displayImage.caption ?? displayImage.alt}
                </div>
                <button
                  type="button"
                  data-lightbox-chrome=""
                  aria-label="下一张"
                  disabled={displayIndex < 0 || displayIndex >= images.length - 1}
                  onClick={() => move(1)}
                  className={cn(CONTROL_CLASS, "pointer-events-auto")}
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </motion.div>
            </div>
          </div>
        </>
      )}
    </ModalShell>
  );
}
