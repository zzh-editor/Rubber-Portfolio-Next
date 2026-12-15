"use client";
// beui.dev/components/motion/image-viewer（无极 FLIP 缩放归位 + 原生 Top-Layer <dialog> + 轻量缩略图分离）

import { ChevronLeft, ChevronRight, Minus, Plus, X } from "lucide-react";
import {
  type HTMLMotionProps,
  type Variants,
  AnimatePresence,
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type ComponentPropsWithRef,
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { EASE_OUT, SPRING_PRESS } from "@/lib/ease";
import { PresenceGate } from "@/lib/presence-gate";
import { cn } from "@/lib/utils";

export const imageViewerMessages = {
  label: "照片画廊",
  open: "查看 {alt}",
  counter: "{current} / {total}",
  close: "关闭大图",
  previous: "上一张",
  next: "下一张",
  loadError: "无法加载该图片。",
  zoomIn: "放大图片",
  zoomOut: "还原缩放",
  panHelp: "放大后可拖动图片平移，或聚焦此按钮使用方向键移动视野。",
};

export type ImageViewerMessages = typeof imageViewerMessages;

export interface LightboxImage {
  id: string;
  src: string;
  thumbnailSrc?: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
}

export interface MorphingLightboxProps {
  images: LightboxImage[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (id: string | null) => void;
  label?: string;
  className?: string;
  thumbnailClassName?: string;
  renderCaption?: (image: LightboxImage) => ReactNode;
  children?: ReactNode;
  labels?: Partial<ImageViewerMessages>;
}

interface ViewportRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

// 临界阻尼无回弹弹簧：确保展开、换比例、归位全程无极且无抖动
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
  stiffness: 400,
  damping: 40,
  mass: 0.65,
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

const controlClass =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-30 disabled:cursor-default";

export type ImageViewerImage = LightboxImage;
export type ImageViewerProps = MorphingLightboxProps;

type FormatMessage = (
  key: keyof ImageViewerMessages,
  values?: Record<string, string | number>
) => string;

type ViewerContextValue = {
  images: LightboxImage[];
  value: string | null;
  image: LightboxImage | undefined;
  index: number;
  closingImage: LightboxImage | undefined;
  closingIndex: number;
  hiddenThumbnailId: string | null;
  finishClose: () => void;
  label: string;
  t: FormatMessage;
  groupId: string;
  reduce: boolean;
  renderCaption?: (image: LightboxImage) => ReactNode;
  select: (id: string | null) => void;
  move: (direction: -1 | 1) => void;
};

const ViewerContext = createContext<ViewerContextValue | null>(null);

function useViewerContext(part: string) {
  const context = useContext(ViewerContext);
  if (!context) throw new Error(`${part} must be used within ImageViewer.`);
  return context;
}

export function useImageViewer() {
  const { images, value, image, index, select, move } =
    useViewerContext("useImageViewer");
  return {
    images,
    value,
    image,
    index,
    hasPrevious: index > 0,
    hasNext: index >= 0 && index < images.length - 1,
    select,
    close: () => select(null),
    previous: () => move(-1),
    next: () => move(1),
  };
}

function computeTargetRect(
  stage: DOMRect,
  imgW: number,
  imgH: number
): ViewportRect {
  const availW = Math.max(120, stage.width);
  const availH = Math.max(120, stage.height);
  const scale = Math.min(availW / imgW, availH / imgH);
  const width = imgW * scale;
  const height = imgH * scale;
  return {
    left: stage.left + (stage.width - width) / 2,
    top: stage.top + (stage.height - height) / 2,
    width,
    height,
  };
}

function findThumbRect(imageId: string): ViewportRect | null {
  if (typeof document === "undefined") return null;
  const el = document.querySelector<HTMLElement>(`[data-photo-id="${imageId}"]`);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return null;
  // 若完全离开视口则回退为居中缩放淡入，避免从屏幕外飞入
  if (r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) {
    return null;
  }
  return {
    left: r.left,
    top: r.top,
    width: r.width,
    height: r.height,
  };
}

export function ImageViewer({
  images,
  value: controlledValue,
  defaultValue = null,
  onValueChange,
  label: labelProp,
  className,
  thumbnailClassName,
  renderCaption,
  children,
  labels,
}: ImageViewerProps) {
  const t: FormatMessage = (key, values) => {
    const template = labels?.[key] ?? imageViewerMessages[key];
    if (!values) return template;
    return template.replace(/\{(\w+)\}/g, (match, name: string) => {
      const val = values[name];
      return val === undefined ? match : String(val);
    });
  };
  const label = labelProp ?? t("label");
  const [internalValue, setInternalValue] = useState(defaultValue);
  const value = controlledValue === undefined ? internalValue : controlledValue;
  const index = images.findIndex((item) => item.id === value);
  const image = images[index];

  // 记录正在执行 FLIP 归位动画的照片，确保返回缩略图过程中原位置留白且弹窗不提前关闭
  const [prevValue, setPrevValue] = useState<string | null>(value);
  const [closingId, setClosingId] = useState<string | null>(null);
  if (value !== prevValue) {
    setPrevValue(value);
    if (value !== null) {
      setClosingId(null);
    } else if (prevValue !== null) {
      setClosingId(prevValue);
    }
  }

  const closingIndex = closingId ? images.findIndex((item) => item.id === closingId) : -1;
  const closingImage = closingIndex >= 0 ? images[closingIndex] : undefined;
  const hiddenThumbnailId = image?.id ?? closingImage?.id ?? null;

  const finishClose = useCallback(() => {
    setClosingId(null);
  }, []);

  const groupId = useId();
  const reduce = useReducedMotion() ?? false;

  const select = useCallback(
    (id: string | null) => {
      if (controlledValue === undefined) setInternalValue(id);
      onValueChange?.(id);
    },
    [controlledValue, onValueChange]
  );

  if (controlledValue === undefined && internalValue !== null && index < 0) {
    setInternalValue(null);
  }

  const move = useCallback(
    (direction: -1 | 1) => {
      const next = images[index + direction];
      if (image && next) select(next.id);
    },
    [images, index, image, select]
  );

  return (
    <ViewerContext.Provider
      value={{
        images,
        value,
        image,
        index,
        closingImage,
        closingIndex,
        hiddenThumbnailId,
        finishClose,
        label,
        t,
        groupId,
        reduce,
        renderCaption,
        select,
        move,
      }}
    >
      {children === undefined ? (
        <>
          <ImageViewerGallery className={className}>
            {images.map((item) => (
              <ImageViewerThumbnail
                key={item.id}
                imageId={item.id}
                className={thumbnailClassName}
              />
            ))}
          </ImageViewerGallery>
          <ImageViewerContent />
        </>
      ) : (
        children
      )}
    </ViewerContext.Provider>
  );
}

export { ImageViewer as MorphingLightbox };

export function ImageViewerGallery({
  className,
  ...props
}: ComponentPropsWithRef<"section">) {
  const { label } = useViewerContext("ImageViewerGallery");
  return (
    <section
      aria-label={label}
      {...props}
      className={cn("grid w-full grid-cols-2 gap-3 sm:grid-cols-3", className)}
    />
  );
}

export interface ImageViewerThumbnailProps
  extends Omit<HTMLMotionProps<"button">, "children"> {
  imageId: string;
  imageClassName?: string;
  loading?: "eager" | "lazy";
  children?: ReactNode;
}

export function ImageViewerThumbnail({
  imageId,
  className,
  imageClassName,
  loading = "lazy",
  children,
  onClick,
  disabled,
  ...props
}: ImageViewerThumbnailProps) {
  const { images, value, hiddenThumbnailId, t, reduce, select } = useViewerContext(
    "ImageViewerThumbnail"
  );
  const image = images.find((item) => item.id === imageId);
  if (!image) {
    throw new Error(`ImageViewerThumbnail: unknown image id "${imageId}".`);
  }
  const thumbUrl = image.thumbnailSrc ?? image.src;
  const isSelected = image.id === value;
  const isHidden = image.id === hiddenThumbnailId;

  return (
    <motion.button
      type="button"
      data-photo-id={image.id}
      aria-label={t("open", { alt: image.alt })}
      whileTap={reduce ? undefined : { scale: 0.98 }}
      transition={SPRING_PRESS}
      {...props}
      disabled={disabled}
      aria-haspopup="dialog"
      aria-expanded={isSelected}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && !disabled) select(image.id);
      }}
      className={cn(
        "relative overflow-hidden rounded-lg bg-neutral-100 dark:bg-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400",
        className
      )}
    >
      {/* 网格永远仅保留轻量 480px WebP 缩略图，避免高分辨率原图长期驻留 */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={thumbUrl}
        alt={image.alt}
        width={image.width}
        height={image.height}
        loading={loading}
        decoding="async"
        draggable={false}
        onError={(e) => {
          const imgEl = e.currentTarget;
          if (thumbUrl !== image.src && imgEl.getAttribute("src") !== image.src) {
            imgEl.src = image.src;
          }
        }}
        className={cn(
          "block h-full w-full object-cover transition-opacity duration-75",
          isHidden ? "opacity-0" : "opacity-100",
          imageClassName
        )}
      />
      {children}
    </motion.button>
  );
}

export function ImageViewerCounter({
  className,
  ...props
}: ComponentPropsWithRef<"span">) {
  const { index, closingIndex, images, t } = useViewerContext("ImageViewerCounter");
  const displayIndex = index >= 0 ? index : closingIndex;
  return (
    <span
      aria-live="polite"
      {...props}
      className={cn("inline-block min-w-[9ch] text-left text-xs font-mono tabular-nums", className)}
    >
      {t("counter", { current: Math.max(1, displayIndex + 1), total: images.length })}
    </span>
  );
}

export function ImageViewerCaption({
  className,
  children,
  ...props
}: ComponentPropsWithRef<"div">) {
  const { image, closingImage, renderCaption } = useViewerContext("ImageViewerCaption");
  const active = image ?? closingImage;
  return (
    <div
      aria-live="polite"
      {...props}
      data-lightbox-content=""
      className={cn("min-w-0 truncate text-center text-sm", className)}
    >
      {children ??
        (active &&
          (renderCaption
            ? renderCaption(active)
            : (active.caption ?? active.alt)))}
    </div>
  );
}

type ViewerButtonProps = ComponentPropsWithRef<"button">;

function ViewerButton({
  action,
  className,
  children,
  disabled,
  onClick,
  ...props
}: ViewerButtonProps & { action: "close" | "previous" | "next" }) {
  const { index, images, t, select, move } = useViewerContext(
    "ImageViewer controls"
  );
  const unavailable =
    action === "previous"
      ? index <= 0
      : action === "next"
        ? index < 0 || index >= images.length - 1
        : false;
  const Icon =
    action === "close" ? X : action === "previous" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      aria-label={
        action === "close"
          ? t("close")
          : action === "previous"
            ? t("previous")
            : t("next")
      }
      {...props}
      disabled={disabled || unavailable}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) {
          if (action === "close") select(null);
          else move(action === "previous" ? -1 : 1);
        }
      }}
      className={cn(controlClass, className)}
    >
      {children ?? <Icon size={18} aria-hidden="true" />}
    </button>
  );
}

export function ImageViewerClose(props: ViewerButtonProps) {
  return <ViewerButton {...props} action="close" />;
}

export function ImageViewerPrevious(props: ViewerButtonProps) {
  return <ViewerButton {...props} action="previous" />;
}

export function ImageViewerNext(props: ViewerButtonProps) {
  return <ViewerButton {...props} action="next" />;
}

export interface ImageViewerContentProps {
  className?: string;
  header?: ReactNode;
  children?: ReactNode;
}

/**
 * 使用原生 Top-Layer <dialog> 与真实视口 FLIP 坐标渲染单张原图灯箱：
 * 1. 打开立即聚焦面板并将左右方向键绑定到 window，按键即刻切换；
 * 2. 不同比例图片切换时平滑插值承载框宽高并垫入缩略图，零跳变闪烁；
 * 3. 关闭时将灯箱原图无极缩回对应缩略图，完毕后卸载原图，绝不在画廊网格挂载原图。
 */
export function ImageViewerContent({
  className,
  header,
  children,
}: ImageViewerContentProps) {
  const context = useViewerContext("ImageViewerContent");
  const { image, index, closingImage, closingIndex, finishClose, label, reduce, select, move, t } =
    context;

  const activeImage = image ?? closingImage;
  const activeIndex = image ? index : closingIndex;
  const isClosing = !image && Boolean(closingImage);
  const isVisible = Boolean(activeImage);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const prevOpenIdRef = useRef<string | null>(null);
  const isClosingRef = useRef(isClosing);

  // 放大状态、平移量与图片切换方向（渲染期与 activeImage 同步）
  const [zoom, setZoom] = useState(false);
  const [failed, setFailed] = useState(false);
  const [stageBox, setStageBox] = useState<ViewportRect | null>(null);
  const activeSession = activeImage ? `${activeImage.id}-${activeImage.src}` : "";
  const [navState, setNavState] = useState({
    session: "",
    index: -1,
    direction: 0,
  });

  if (activeSession && navState.session !== activeSession) {
    const dir =
      navState.session && navState.index >= 0 ? (activeIndex < navState.index ? -1 : 1) : 0;
    setNavState({ session: activeSession, index: activeIndex, direction: dir });
    setZoom(false);
    setFailed(false);
  } else if (!activeSession && navState.session !== "") {
    setNavState({ session: "", index: -1, direction: 0 });
    setZoom(false);
    setFailed(false);
  }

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
  const swipeRef = useRef<{ x: number; y: number } | null>(null);
  const panHelp = useId();

  useLayoutEffect(() => {
    isClosingRef.current = isClosing;
  }, [isClosing]);

  // 实时跟踪舞台区域可用尺寸，供缩放居中与 Resize 自适应使用
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage || !isVisible) return;
    const measureStage = () => {
      const r = stage.getBoundingClientRect();
      setStageBox({ left: r.left, top: r.top, width: r.width, height: r.height });
    };
    measureStage();
    const ro = new ResizeObserver(measureStage);
    ro.observe(stage);
    return () => ro.disconnect();
  }, [isVisible]);

  // 同步 Pan 拖拽约束与复位
  useLayoutEffect(() => {
    panX.set(0);
    panY.set(0);
    swipeRef.current = null;
  }, [activeSession, zoom, panX, panY]);

  const panBounds = useMemo(() => {
    if (!activeImage || !stageBox) return { x: 0, y: 0 };
    const target = computeTargetRect(
      new DOMRect(stageBox.left, stageBox.top, stageBox.width, stageBox.height),
      activeImage.width,
      activeImage.height
    );
    return {
      x: Math.max(0, target.width / 2),
      y: Math.max(0, target.height / 2),
    };
  }, [activeImage, stageBox]);

  // 窗口自适应时无动画修正位置（避免打开/关闭动画中打断）
  useLayoutEffect(() => {
    if (!image || isClosing || !stageBox || prevOpenIdRef.current !== image.id) return;
    const target = computeTargetRect(
      new DOMRect(stageBox.left, stageBox.top, stageBox.width, stageBox.height),
      image.width,
      image.height
    );
    baseW.jump(target.width);
    baseH.jump(target.height);
    tx.jump(target.left);
    ty.jump(target.top);
    sx.jump(1);
    sy.jump(1);
  }, [stageBox, image, isClosing, baseW, baseH, tx, ty, sx, sy]);

  // 核心 FLIP 生命周期：打开形变、切图平滑换比例、关闭无极归位（纯 transform，零 Layout Shift）
  useLayoutEffect(() => {
    if (!isVisible || !activeImage) {
      prevOpenIdRef.current = null;
      return;
    }

    const dialog = dialogRef.current;
    const stage = stageRef.current;
    if (!dialog || !stage) return;

    // 1. 进入关闭态：从当前实际屏幕矩形无极缩放飞回背景缩略图
    if (isClosing) {
      let cancelled = false;
      const destRect = findThumbRect(activeImage.id);
      const curL = tx.get();
      const curT = ty.get();
      const bw = Math.max(baseW.get(), 1);
      const bh = Math.max(baseH.get(), 1);
      const curW = bw * sx.get();
      const curH = bh * sy.get();

      const fallbackRect: ViewportRect = {
        left: curL + curW * 0.06,
        top: curT + curH * 0.06,
        width: curW * 0.88,
        height: curH * 0.88,
      };
      const dest = destRect ?? fallbackRect;

      if (reduce) {
        chromeOpacity.jump(0);
        boxOpacity.jump(0);
        if (dialog.open) dialog.close();
        finishClose();
        prevOpenIdRef.current = null;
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
        if (dialog.open) dialog.close();
        finishClose();
      });

      return () => {
        cancelled = true;
        anims.forEach((a) => a.stop());
      };
    }

    // 2. 打开或切图前确保原生 <dialog> 已置于顶层且面板获焦
    const thumbRect = findThumbRect(activeImage.id);
    if (!dialog.open) {
      if (document.activeElement instanceof HTMLElement) {
        returnFocusRef.current = document.activeElement;
      }
      dialog.showModal();
      panelRef.current?.focus({ preventScroll: true });
    }

    const stageRect = stage.getBoundingClientRect();
    const target = computeTargetRect(stageRect, activeImage.width, activeImage.height);
    const targetW = Math.max(target.width, 1);
    const targetH = Math.max(target.height, 1);
    const wasOpenId = prevOpenIdRef.current;
    prevOpenIdRef.current = activeImage.id;

    // 2A. 从相册缩略图首次展开
    if (wasOpenId === null) {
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

    // 2B. 灯箱内左右切换不同比例图片：读取当前屏幕矩阵并以 transform 平滑插值到新比例
    if (wasOpenId !== activeImage.id) {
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
    activeImage,
    reduce,
    finishClose,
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

  // 全局左右方向键监听：打开灯箱后无需手动点击按钮即可直接按方向键切图
  useEffect(() => {
    if (!image || isClosing) return;
    const handleKeyDown = (event: KeyboardEvent) => {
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
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [image, isClosing, zoom, move]);

  return (
    <dialog
      ref={dialogRef}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        select(null);
      }}
      onClose={(event) => {
        event.stopPropagation();
        if (image) select(null);
        if (isClosingRef.current) finishClose();
        const target = returnFocusRef.current;
        returnFocusRef.current = null;
        if (target?.isConnected && !target.closest("[inert]")) {
          target.focus({ preventScroll: true });
        }
      }}
      className="fixed inset-0 m-0 h-dvh w-screen max-h-none max-w-none border-0 bg-transparent p-0 overflow-hidden outline-none backdrop:bg-transparent"
    >
      {isVisible && activeImage && (
        <ViewerContext.Provider value={context}>
          {/* 背景黑色遮罩 */}
          <motion.button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => select(null)}
            style={{ opacity: chromeOpacity }}
            className="fixed inset-0 h-full w-full cursor-default bg-neutral-950"
          />

          {/* 顶部、舞台与底部控制层 */}
          <div className="pointer-events-none fixed inset-3 sm:inset-6">
            <div
              ref={panelRef}
              tabIndex={-1}
              className={cn(
                "flex h-full flex-col outline-none pointer-events-auto",
                isClosing && "pointer-events-none",
                className
              )}
              onPointerDownCapture={(event) => {
                const target = event.target;
                if (
                  target instanceof Element &&
                  !target.closest(
                    "button, a, input, select, textarea, [data-lightbox-content]"
                  )
                ) {
                  event.preventDefault();
                  select(null);
                }
              }}
            >
              {/* 顶部计数与关闭按钮 */}
              <motion.div
                data-lightbox-content=""
                style={{ opacity: chromeOpacity }}
                className="relative z-10 flex items-center justify-between gap-3 pb-3 text-white"
              >
                {header === undefined ? (
                  <>
                    <ImageViewerCounter />
                    <ImageViewerClose />
                  </>
                ) : (
                  header
                )}
              </motion.div>

              {/* 中央舞台区（与上下控制栏同宽，右下角放大按钮与下方右箭头严格右对齐） */}
              <div
                ref={stageRef}
                className="relative flex min-h-0 flex-1 items-center justify-center"
              >
                <motion.button
                  type="button"
                  data-zoom-pan=""
                  aria-label={zoom ? t("zoomOut") : t("zoomIn")}
                  aria-pressed={zoom}
                  aria-describedby={panHelp}
                  style={{ opacity: chromeOpacity }}
                  onKeyDown={(event) => {
                    if (!zoom) return;
                    const dx =
                      event.key === "ArrowLeft"
                        ? -40
                        : event.key === "ArrowRight"
                          ? 40
                          : 0;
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
                    setZoom((current) => !current);
                  }}
                  className={cn(controlClass, "absolute bottom-0 right-0 z-20")}
                >
                  {zoom ? (
                    <Minus size={18} aria-hidden="true" />
                  ) : (
                    <Plus size={18} aria-hidden="true" />
                  )}
                </motion.button>
                <span id={panHelp} className="sr-only">
                  {t("panHelp")}
                </span>
              </div>

              {/* 底部左右切换与图片标题 */}
              <motion.div
                data-lightbox-content=""
                style={{ opacity: chromeOpacity }}
                className="relative z-10 flex items-center justify-between gap-3 pt-3 text-white"
              >
                {children === undefined ? (
                  <>
                    <ImageViewerPrevious />
                    <ImageViewerCaption />
                    <ImageViewerNext />
                  </>
                ) : (
                  children
                )}
              </motion.div>
            </div>
          </div>

          {/* 浮动 FLIP 图片承载框：纯 GPU transform 形变 + 反向等比防拉伸包装，零重排与 Layout Shift */}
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
              <AnimatePresence initial={false} custom={{ direction: navState.direction, reduce }}>
                <PresenceGate key={activeSession}>
                  {({ isPresent: slidePresent, gate }) => (
                    <motion.div
                      {...gate}
                      custom={{ direction: navState.direction, reduce }}
                      variants={slideSwapVariants}
                      initial={navState.direction === 0 ? false : "enter"}
                      animate="visible"
                      exit="exit"
                      className="absolute inset-0"
                    >
                      {/* 底层垫已缓存的轻量缩略图，防止换图或解码瞬间闪黑 */}
                      {activeImage.thumbnailSrc && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={activeImage.thumbnailSrc}
                          alt=""
                          aria-hidden="true"
                          draggable={false}
                          className="absolute inset-0 block h-full w-full select-none object-cover"
                        />
                      )}
                      <motion.img
                        src={activeImage.src}
                        alt={activeImage.alt}
                        width={activeImage.width}
                        height={activeImage.height}
                        draggable={false}
                        onError={() => {
                          if (slidePresent && !isClosing) setFailed(true);
                        }}
                        drag
                        dragListener={zoom && !isClosing}
                        dragConstraints={{
                          left: -panBounds.x,
                          right: panBounds.x,
                          top: -panBounds.y,
                          bottom: panBounds.y,
                        }}
                        dragElastic={0.08}
                        dragMomentum={false}
                        animate={{
                          scale: zoom && !isClosing ? 2 : 1,
                        }}
                        transition={reduce ? { duration: 0 } : FLIP_SWAP_SPRING}
                        onPointerDown={(event) => {
                          event.preventDefault();
                          if (!zoom && !isClosing && event.isPrimary) {
                            swipeRef.current = { x: event.clientX, y: event.clientY };
                          }
                        }}
                        onPointerUp={(event) => {
                          const start = swipeRef.current;
                          swipeRef.current = null;
                          if (!start || zoom || isClosing) return;
                          const dx = event.clientX - start.x;
                          const dy = event.clientY - start.y;
                          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
                            move(dx < 0 ? 1 : -1);
                          }
                        }}
                        onPointerCancel={() => {
                          swipeRef.current = null;
                        }}
                        className="relative block h-full w-full select-none object-cover"
                        style={{
                          x: panX,
                          y: panY,
                          touchAction: zoom ? "none" : "pan-y",
                          cursor: zoom ? "grab" : undefined,
                        }}
                      />
                    </motion.div>
                  )}
                </PresenceGate>
              </AnimatePresence>
            </motion.div>
            {failed && (
              <p
                role="status"
                className="absolute inset-0 flex items-center justify-center bg-neutral-900 p-4 text-center text-sm text-white"
              >
                {t("loadError")}
              </p>
            )}
          </motion.div>
        </ViewerContext.Provider>
      )}
    </dialog>
  );
}
