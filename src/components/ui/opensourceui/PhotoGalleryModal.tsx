"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
  useId,
} from "react";
import { motion, useReducedMotion, type Transition } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ModalShell } from "@/components/ui/modal-shell";
import {
  PhotoLightbox,
  usePhotoLightbox,
  type LightboxImage,
} from "@/components/ui/photo-lightbox";
import {
  photoProjects,
  PHOTO_COUNTS,
  type PhotoProject,
} from "@/data/photography.generated";

export interface GalleryOpenRequest {
  nonce: number;
  category: "all" | "tws" | "personal";
  targetPhotoId: string | null;
}

interface PhotoGalleryModalProps {
  open: boolean;
  request: GalleryOpenRequest | null;
  onOpenChange: (open: boolean) => void;
}

const PILL_SPRING: Transition = {
  type: "spring",
  duration: 0.58,
  bounce: 0.32,
};

const BATCH_SIZE = 36;

const MAIN_CATEGORIES = [
  { id: "all" as const, label: "全部" },
  { id: "tws" as const, label: "TodayWellSpent" },
  { id: "personal" as const, label: "个人摄影" },
];

const ALL_PHOTO_INDEX_BY_ID = new Map<string, number>();
(() => {
  let idx = 0;
  for (const proj of photoProjects) {
    for (const p of proj.photos) {
      ALL_PHOTO_INDEX_BY_ID.set(p.id, idx++);
    }
  }
})();

export function PhotoGalleryModal({
  open,
  request,
  onOpenChange,
}: PhotoGalleryModalProps) {
  const galleryTitleId = useId();
  const shouldReduceMotion = useReducedMotion();
  const mainTabRefs = useRef<Record<"all" | "tws" | "personal", HTMLButtonElement | null>>({
    all: null,
    tws: null,
    personal: null,
  });

  const [mainCategory, setMainCategory] = useState<"all" | "tws" | "personal">("all");
  const [twsSubCategory, setTwsSubCategory] = useState<string>("all");
  const [renderLimit, setRenderLimit] = useState(BATCH_SIZE);
  const [pendingScrollPhotoId, setPendingScrollPhotoId] = useState<string | null>(null);
  const lastHandledNonceRef = useRef<number | null>(null);

  const galleryScrollContainerRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const {
    activeId: activePhotoId,
    closingId: closingPhotoId,
    hiddenThumbId,
    openPhoto,
    closePhoto,
    finishClose,
    resetPhoto,
    selectPhoto,
  } = usePhotoLightbox();

  // 响应外部打开请求（如从胶卷特定照片或工作区“👀 看看照片”进入）
  useEffect(() => {
    if (!open || !request || lastHandledNonceRef.current === request.nonce) return;
    lastHandledNonceRef.current = request.nonce;

    queueMicrotask(() => {
      resetPhoto();
      setMainCategory(request.category);
      setTwsSubCategory("all");

      let nextLimit = BATCH_SIZE;
      if (request.targetPhotoId) {
        const foundIdx = ALL_PHOTO_INDEX_BY_ID.get(request.targetPhotoId);
        if (foundIdx !== undefined) {
          nextLimit = Math.max(BATCH_SIZE, Math.min(PHOTO_COUNTS.all, foundIdx + 16));
        }
      } else {
        galleryScrollContainerRef.current?.scrollTo({ top: 0, behavior: "instant" });
      }
      setRenderLimit(nextLimit);
      setPendingScrollPhotoId(request.targetPhotoId);
    });
  }, [open, request, resetPhoto]);

  const handleSelectMainCategory = useCallback(
    (catId: "all" | "tws" | "personal") => {
      setMainCategory(catId);
      setTwsSubCategory("all");
      setRenderLimit(BATCH_SIZE);
      galleryScrollContainerRef.current?.scrollTo({ top: 0, behavior: "instant" });
      selectPhoto(null);
    },
    [selectPhoto]
  );

  const handleSelectTwsSubCategory = useCallback(
    (subId: string) => {
      setTwsSubCategory(subId);
      setRenderLimit(BATCH_SIZE);
      galleryScrollContainerRef.current?.scrollTo({ top: 0, behavior: "instant" });
      selectPhoto(null);
    },
    [selectPhoto]
  );

  const viewerImages = useMemo<LightboxImage[]>(() => {
    let filteredProjects: PhotoProject[] = [];
    if (mainCategory === "all") {
      filteredProjects = photoProjects;
    } else if (mainCategory === "personal") {
      filteredProjects = photoProjects.filter((p) => p.group === "personal");
    } else if (twsSubCategory === "all") {
      filteredProjects = photoProjects.filter((p) => p.group === "tws");
    } else {
      filteredProjects = photoProjects.filter((p) => p.id === twsSubCategory);
    }

    const list: LightboxImage[] = [];
    for (const proj of filteredProjects) {
      proj.photos.forEach((asset, idx) => {
        list.push({
          id: asset.id,
          src: asset.fullSrc,
          thumbnailSrc: asset.thumbSrc,
          alt: `${proj.title} #${idx + 1}`,
          width: asset.width,
          height: asset.height,
          caption: proj.title,
        });
      });
    }
    return list;
  }, [mainCategory, twsSubCategory]);

  const visibleViewerImages = useMemo(
    () => viewerImages.slice(0, renderLimit),
    [viewerImages, renderLimit]
  );

  const activePhotoIndex = useMemo(() => {
    if (!activePhotoId) return null;
    const idx = viewerImages.findIndex((item) => item.id === activePhotoId);
    return idx >= 0 ? idx : null;
  }, [activePhotoId, viewerImages]);

  // 哨兵触底流式加载
  useEffect(() => {
    if (!open || activePhotoId !== null) return;
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setRenderLimit((prev) =>
            prev >= viewerImages.length ? prev : Math.min(prev + BATCH_SIZE, viewerImages.length)
          );
        }
      },
      { root: galleryScrollContainerRef.current, rootMargin: "300px" }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [open, activePhotoId, viewerImages.length]);

  const handleGalleryScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      const target = e.currentTarget;
      if (target.scrollHeight - target.scrollTop - target.clientHeight < 600) {
        setRenderLimit((prev) =>
          prev >= viewerImages.length ? prev : Math.min(prev + BATCH_SIZE, viewerImages.length)
        );
      }
    },
    [viewerImages.length]
  );

  useEffect(() => {
    if (!open || !pendingScrollPhotoId) return;
    let cancelled = false;
    const raf = requestAnimationFrame(() => {
      if (cancelled) return;
      const cardEl = galleryScrollContainerRef.current?.querySelector<HTMLElement>(
        `[data-photo-id="${pendingScrollPhotoId}"]`
      );
      if (cardEl) {
        cardEl.scrollIntoView({ block: "center", behavior: "instant" });
        setPendingScrollPhotoId(null);
      }
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [open, pendingScrollPhotoId, visibleViewerImages]);

  const handleSelectPhotoInLightbox = useCallback(
    (nextId: string) => {
      selectPhoto(nextId);
      const nextIdx = viewerImages.findIndex((item) => item.id === nextId);
      if (nextIdx >= 0 && nextIdx >= renderLimit - 4) {
        setRenderLimit((prev) =>
          Math.max(prev, Math.min(nextIdx + BATCH_SIZE, viewerImages.length))
        );
      }
      requestAnimationFrame(() => {
        const cardEl = galleryScrollContainerRef.current?.querySelector<HTMLElement>(
          `[data-photo-id="${nextId}"]`
        );
        cardEl?.scrollIntoView({ block: "nearest", behavior: "instant" });
      });
    },
    [viewerImages, renderLimit, selectPhoto]
  );

  // 大图模式下预加载相邻 1920w WebP 原图
  useEffect(() => {
    if (!open || activePhotoIndex === null) return;
    for (const i of [activePhotoIndex - 1, activePhotoIndex + 1]) {
      const target = viewerImages[i];
      if (target) {
        const img = new window.Image();
        img.src = target.src;
      }
    }
  }, [open, activePhotoIndex, viewerImages]);

  const handleMainTabKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
      let nextIndex: number | null = null;
      if (e.key === "ArrowRight") nextIndex = (idx + 1) % MAIN_CATEGORIES.length;
      else if (e.key === "ArrowLeft")
        nextIndex = (idx - 1 + MAIN_CATEGORIES.length) % MAIN_CATEGORIES.length;
      else if (e.key === "Home") nextIndex = 0;
      else if (e.key === "End") nextIndex = MAIN_CATEGORIES.length - 1;
      if (nextIndex !== null) {
        e.preventDefault();
        const nextCat = MAIN_CATEGORIES[nextIndex].id;
        handleSelectMainCategory(nextCat);
        mainTabRefs.current[nextCat]?.focus();
      }
    },
    [handleSelectMainCategory]
  );

  return (
    <>
      <ModalShell
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            resetPhoto();
            onOpenChange(false);
          }
        }}
        ariaLabelledBy={galleryTitleId}
        pauseBackgroundMedia
        className="fixed inset-0 m-0 h-full w-full max-h-none max-w-none border-0 bg-neutral-50 dark:bg-[#0c0c0c] p-0 text-neutral-900 dark:text-neutral-100 open:flex flex-col select-none overflow-hidden transition-colors backdrop:bg-neutral-50 dark:backdrop:bg-[#0c0c0c]"
      >
        {open && (
          <div
            onClick={() => onOpenChange(false)}
            className="flex-1 w-full min-h-0 flex flex-col items-center justify-between pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] px-5 sm:pt-8 sm:px-8 sm:pb-8 overflow-hidden"
          >
            {/* 顶部工具栏 */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-5xl h-9 sm:h-10 flex items-center justify-between mb-3.5 z-10 shrink-0"
            >
              <div className="flex items-center min-w-0">
                <h1
                  id={galleryTitleId}
                  className="text-sm sm:text-base font-sans font-bold tracking-tight text-balance truncate max-w-[72vw] sm:max-w-xl"
                >
                  照片
                </h1>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="hidden sm:inline-block min-w-[10.5ch] text-right text-xs font-mono tabular-nums text-neutral-600 dark:text-neutral-400 select-none">
                  {viewerImages.length} 张照片
                </span>
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="hidden sm:flex items-center justify-center size-10 rounded-full hover:bg-neutral-200 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400"
                  aria-label="关闭"
                  title="关闭"
                >
                  <X className="size-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* 分类胶囊栏与照片网格 */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-5xl flex-1 min-h-0 flex flex-col overflow-hidden"
            >
              <div
                role="tablist"
                aria-label="摄影作品分类"
                className="inline-flex items-center p-0.5 min-[370px]:p-1 rounded-full bg-neutral-100 dark:bg-neutral-800/90 border border-neutral-200/80 dark:border-neutral-700/80 shrink-0 self-start mb-2 overflow-x-auto no-scrollbar max-w-full"
              >
                {MAIN_CATEGORIES.map((cat, idx) => {
                  const isActive = mainCategory === cat.id;
                  const count =
                    cat.id === "all"
                      ? PHOTO_COUNTS.all
                      : cat.id === "tws"
                        ? PHOTO_COUNTS.tws
                        : PHOTO_COUNTS.personal;
                  return (
                    <button
                      key={`main-cat-${cat.id}`}
                      ref={(el) => {
                        mainTabRefs.current[cat.id] = el;
                      }}
                      id={`gallery-tab-${cat.id}`}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      tabIndex={isActive ? 0 : -1}
                      onKeyDown={(e) => handleMainTabKeyDown(e, idx)}
                      onClick={() => handleSelectMainCategory(cat.id)}
                      className={cn(
                        "relative rounded-full px-1.5 min-[360px]:px-2.5 sm:px-3.5 py-1.5 text-[10.5px] min-[360px]:text-[11px] sm:text-xs font-sans font-medium whitespace-nowrap transition-colors cursor-pointer select-none z-10 flex items-center gap-0.5 min-[360px]:gap-1 sm:gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400",
                        isActive
                          ? "text-white dark:text-neutral-900"
                          : "text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white"
                      )}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="mainCategoryPill"
                          transition={PILL_SPRING}
                          className="absolute inset-0 rounded-full bg-neutral-900 dark:bg-white shadow-sm -z-10"
                        />
                      )}
                      <span>{cat.label}</span>
                      <span
                        className={cn(
                          "text-[0.5625rem] min-[360px]:text-[0.625rem] tabular-nums font-mono",
                          isActive ? "opacity-90" : "opacity-75"
                        )}
                      >
                        ({count})
                      </span>
                    </button>
                  );
                })}
              </div>

              <div
                ref={galleryScrollContainerRef}
                onScroll={handleGalleryScroll}
                className="w-full flex-1 min-h-0 overflow-y-auto py-1 flex flex-col no-scrollbar"
              >
                {mainCategory === "tws" && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: shouldReduceMotion ? 0.08 : 0.16 }}
                    className="mb-3 shrink-0"
                  >
                    <div className="grid grid-rows-2 grid-flow-col auto-cols-max gap-1.5 overflow-x-auto no-scrollbar py-0.5 max-w-full">
                      <button
                        type="button"
                        aria-pressed={twsSubCategory === "all"}
                        onClick={() => handleSelectTwsSubCategory("all")}
                        className={cn(
                          "px-3 py-1 rounded-full text-xs font-sans font-medium whitespace-nowrap transition-colors cursor-pointer text-left border tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400",
                          twsSubCategory === "all"
                            ? "bg-neutral-800 text-white dark:bg-white dark:text-neutral-900 border-transparent shadow-xs"
                            : "bg-neutral-100 dark:bg-neutral-800/80 text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white border-neutral-200/70 dark:border-neutral-700/70"
                        )}
                      >
                        全部 TWS 项目 ({PHOTO_COUNTS.tws})
                      </button>

                      {photoProjects
                        .filter((p) => p.group === "tws")
                        .map((p) => (
                          <button
                            key={`tws-sub-${p.id}`}
                            type="button"
                            aria-pressed={twsSubCategory === p.id}
                            onClick={() => handleSelectTwsSubCategory(p.id)}
                            className={cn(
                              "px-3 py-1 rounded-full text-xs font-sans font-medium whitespace-nowrap transition-colors cursor-pointer text-left border tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400",
                              twsSubCategory === p.id
                                ? "bg-neutral-800 text-white dark:bg-white dark:text-neutral-900 border-transparent shadow-xs"
                                : "bg-neutral-100 dark:bg-neutral-800/80 text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white border-neutral-200/70 dark:border-neutral-700/70"
                            )}
                          >
                            {p.title} ({p.photos.length})
                          </button>
                        ))}
                    </div>
                  </motion.div>
                )}

                <section
                  key={`${mainCategory}-${twsSubCategory}`}
                  role="tabpanel"
                  aria-label="照片画廊"
                  aria-labelledby={`gallery-tab-${mainCategory}`}
                  className="grid w-full grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-1"
                >
                  {visibleViewerImages.map((img, idx) => {
                    const isHidden = hiddenThumbId === img.id || activePhotoId === img.id;
                    return (
                      <button
                        key={`grid-photo-${img.id}`}
                        type="button"
                        data-photo-id={img.id}
                        aria-label={`查看 ${img.alt}`}
                        aria-haspopup="dialog"
                        aria-expanded={activePhotoId === img.id}
                        onClick={() => openPhoto(img.id)}
                        className="relative aspect-[4/3] overflow-hidden rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 group transition-transform duration-300 hover:scale-[1.01] hover:border-neutral-400 active:scale-[0.98] cursor-pointer text-left shadow-2xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          data-thumb-img=""
                          src={img.thumbnailSrc}
                          alt={img.alt}
                          width={img.width}
                          height={img.height}
                          loading={idx < 8 ? "eager" : "lazy"}
                          decoding="async"
                          draggable={false}
                          className={cn(
                            "block size-full object-cover transition-transform duration-300 group-hover:scale-105",
                            isHidden ? "opacity-0" : "opacity-100"
                          )}
                        />
                        <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/70 via-black/30 to-transparent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity pointer-events-none">
                          <span className="text-[0.6875rem] font-sans font-medium text-white truncate block drop-shadow-sm">
                            {img.caption}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </section>

                <div ref={sentinelRef} className="h-10 w-full shrink-0" />
              </div>
            </div>

            {/* 移动端右下角返回钮 */}
            {activePhotoId === null && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] right-[max(1.25rem,env(safe-area-inset-right))] sm:bottom-8 sm:right-8 sm:hidden z-20 flex flex-col items-end pointer-events-auto"
              >
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className={cn(
                    "relative flex items-center justify-center size-9 sm:size-10 rounded-full",
                    "after:content-[''] after:absolute after:-inset-1.5",
                    "border transition-all duration-300 cursor-pointer shadow-xs active:scale-95",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400",
                    "bg-white/90 text-neutral-800 border-black/10 hover:border-black/20 hover:bg-white",
                    "dark:bg-neutral-900/90 dark:text-neutral-200 dark:border-white/15 dark:hover:border-white/30 dark:hover:bg-neutral-800"
                  )}
                  aria-label="退出相册"
                  title="退出相册"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}
      </ModalShell>

      <PhotoLightbox
        images={viewerImages}
        activeId={activePhotoId}
        closingId={closingPhotoId}
        onSelect={handleSelectPhotoInLightbox}
        onClose={closePhoto}
        onFinishClose={finishClose}
        label="照片"
      />
    </>
  );
}
