"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
  useSyncExternalStore,
  useId,
} from "react";
import Image from "next/image";
import { motion, useReducedMotion, AnimatePresence, type Transition } from "motion/react";
import { Play, X, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { Marquee } from "@/components/ui/beui/marquee";
import { ModalShell } from "@/components/ui/modal-shell";
import {
  PhotoLightbox,
  usePhotoLightbox,
  type LightboxImage,
} from "@/components/ui/photo-lightbox";
import { type ProjectItem } from "@/data/site-content";
import {
  photoProjects,
  getRandomSixPhotos,
  DEFAULT_SIX_PHOTOS,
  PHOTO_COUNTS,
  type FilmPhotoCard,
  type PhotoProject,
} from "@/data/photography.generated";

// 客户端安全快照（避免 SSR/水合不一致，同时保证每次进入页面随机 6 张）
let clientRandomPhotosCache: FilmPhotoCard[] | null = null;
const emptySubscribe = () => () => {};

function useRandomSixPhotos(): FilmPhotoCard[] {
  return useSyncExternalStore(
    emptySubscribe,
    () => {
      if (!clientRandomPhotosCache) {
        clientRandomPhotosCache = getRandomSixPhotos();
      }
      return clientRandomPhotosCache;
    },
    () => DEFAULT_SIX_PHOTOS
  );
}

interface DualFilmAccordionProps {
  videoItems: ProjectItem[];
  className?: string;
}

const PILL_SPRING: Transition = {
  type: "spring",
  duration: 0.58,
  bounce: 0.32,
};

const BATCH_SIZE = 36;
const SPROCKET_INDICES = Array.from({ length: 48 }, (_, i) => i);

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

function getVideoEmbedUrl(item: ProjectItem): string | null {
  if (item.platform === "bilibili") {
    const match = item.videoUrl.match(/BV[a-zA-Z0-9]+/);
    if (!match) return null;
    return `https://player.bilibili.com/player.html?bvid=${match[0]}&page=1&high_quality=1&danmaku=0&as_wide=1&autoplay=1`;
  }
  const match = item.videoUrl.match(/vimeo\.com\/(\d+)/);
  if (!match) return null;
  return `https://player.vimeo.com/video/${match[1]}?autoplay=1&dnt=1&title=0&byline=0&portrait=0`;
}

export function DualFilmAccordion({ videoItems, className }: DualFilmAccordionProps) {
  const galleryTitleId = useId();
  const videoTitleId = useId();
  const videoPlaylistRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const mainTabRefs = useRef<Record<"all" | "tws" | "personal", HTMLButtonElement | null>>({
    all: null,
    tws: null,
    personal: null,
  });

  const [activeStrip, setActiveStrip] = useState<"video" | "photo">("video");
  const randomPhotos = useRandomSixPhotos();
  const [activeVideo, setActiveVideo] = useState<ProjectItem | null>(null);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [mainCategory, setMainCategory] = useState<"all" | "tws" | "personal">("all");
  const [twsSubCategory, setTwsSubCategory] = useState<string>("all");
  const [renderLimit, setRenderLimit] = useState(BATCH_SIZE);
  const [showReturnHint, setShowReturnHint] = useState(false);
  const [pendingScrollPhotoId, setPendingScrollPhotoId] = useState<string | null>(null);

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

  const handleUserActivity = useCallback(() => {
    setShowReturnHint(false);
  }, []);

  // 仅移动端处于相册网格态且无大图打开时，停留 5 秒提示返回按钮
  useEffect(() => {
    if (!isGalleryOpen || activePhotoId !== null) return;
    if (window.matchMedia("(min-width: 640px)").matches) return;
    const timer = setTimeout(() => setShowReturnHint(true), 5000);
    return () => clearTimeout(timer);
  }, [isGalleryOpen, activePhotoId]);

  const handleSelectMainCategory = useCallback(
    (catId: "all" | "tws" | "personal") => {
      setMainCategory(catId);
      setTwsSubCategory("all");
      setRenderLimit(BATCH_SIZE);
      galleryScrollContainerRef.current?.scrollTo({ top: 0, behavior: "instant" });
      setShowReturnHint(false);
      selectPhoto(null);
    },
    [selectPhoto]
  );

  const handleSelectTwsSubCategory = useCallback(
    (subId: string) => {
      setTwsSubCategory(subId);
      setRenderLimit(BATCH_SIZE);
      galleryScrollContainerRef.current?.scrollTo({ top: 0, behavior: "instant" });
      setShowReturnHint(false);
      selectPhoto(null);
    },
    [selectPhoto]
  );

  // 监听外部事件（如工作板块 TodayWellSpent「👀 看看照片」）
  useEffect(() => {
    const handleOpenGalleryEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ category?: "all" | "tws" | "personal" }>;
      setIsGalleryOpen(true);
      handleSelectMainCategory(customEvent.detail?.category || "tws");
    };
    window.addEventListener("open-gallery", handleOpenGalleryEvent);
    return () => window.removeEventListener("open-gallery", handleOpenGalleryEvent);
  }, [handleSelectMainCategory]);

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
    if (!isGalleryOpen || activePhotoId !== null) return;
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
  }, [isGalleryOpen, activePhotoId, viewerImages.length]);

  const handleGalleryScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      handleUserActivity();
      const target = e.currentTarget;
      if (target.scrollHeight - target.scrollTop - target.clientHeight < 600) {
        setRenderLimit((prev) =>
          prev >= viewerImages.length ? prev : Math.min(prev + BATCH_SIZE, viewerImages.length)
        );
      }
    },
    [viewerImages.length, handleUserActivity]
  );

  const handleOpenGeneralGallery = useCallback(
    (card?: FilmPhotoCard) => {
      setIsGalleryOpen(true);
      setMainCategory("all");
      setTwsSubCategory("all");
      setShowReturnHint(false);
      selectPhoto(null);

      let nextLimit = BATCH_SIZE;
      let targetId: string | null = null;
      if (card) {
        targetId = `${card.projectId}-${card.photoIndex}`;
        const foundIdx = ALL_PHOTO_INDEX_BY_ID.get(targetId);
        if (foundIdx !== undefined) {
          nextLimit = Math.max(BATCH_SIZE, Math.min(PHOTO_COUNTS.all, foundIdx + 16));
        }
      }
      setRenderLimit(nextLimit);
      setPendingScrollPhotoId(targetId);
    },
    [selectPhoto]
  );

  useEffect(() => {
    if (!isGalleryOpen || !pendingScrollPhotoId) return;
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
  }, [isGalleryOpen, pendingScrollPhotoId, visibleViewerImages]);

  const handleSelectPhotoInLightbox = useCallback(
    (nextId: string) => {
      handleUserActivity();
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
    [viewerImages, renderLimit, handleUserActivity, selectPhoto]
  );

  // 视频弹窗底部横向列表左右渐隐降级监听
  useEffect(() => {
    const scroller = videoPlaylistRef.current;
    if (!scroller || !activeVideo) return;

    scroller.classList.remove("more-start", "more-end");
    if (typeof CSS !== "undefined" && CSS.supports("animation-timeline", "scroll()")) return;

    const first = scroller.firstElementChild;
    const last = scroller.lastElementChild;
    if (!first || !last) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, intersectionRatio } of entries) {
          if (target === first) scroller.classList.toggle("more-start", intersectionRatio < 1);
          if (target === last) scroller.classList.toggle("more-end", intersectionRatio < 1);
        }
      },
      { root: scroller, threshold: 1, rootMargin: "1px" }
    );
    observer.observe(first);
    observer.observe(last);
    return () => observer.disconnect();
  }, [activeVideo]);

  // 大图模式下预加载相邻 1920w WebP 原图
  useEffect(() => {
    if (!isGalleryOpen || activePhotoIndex === null) return;
    for (const i of [activePhotoIndex - 1, activePhotoIndex + 1]) {
      const target = viewerImages[i];
      if (target) {
        const img = new window.Image();
        img.src = target.src;
      }
    }
  }, [isGalleryOpen, activePhotoIndex, viewerImages]);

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

  const activeVideoEmbedUrl = activeVideo ? getVideoEmbedUrl(activeVideo) : null;
  const otherVideos = useMemo(
    () => (activeVideo ? videoItems.filter((item) => item.id !== activeVideo.id) : []),
    [videoItems, activeVideo]
  );

  const isAnyModalOpen = isGalleryOpen || activeVideo !== null;

  return (
    <>
      <div
        className={cn(
          "w-full h-[216px] sm:h-[246px] flex items-stretch gap-2.5 sm:gap-3.5 select-none py-1 px-0.5",
          className
        )}
      >
        {/* ==================== 1. 左侧：视频胶卷 ==================== */}
        <div
          className={cn(
            "h-full rounded-2xl select-none relative overflow-hidden [contain:layout_paint] transition-[flex-grow,width,border-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
            activeStrip === "video"
              ? "flex-1 min-w-0 bg-neutral-900 border border-neutral-800 shadow-md group cursor-default"
              : "w-13 sm:w-16 shrink-0 bg-gradient-to-b from-neutral-800 via-neutral-900 to-neutral-950 border border-neutral-700/80 hover:border-neutral-500"
          )}
        >
          <div
            inert={activeStrip !== "video"}
            className={cn(
              "h-full w-[1400px] absolute left-0 top-0 flex flex-col justify-between py-3 pointer-events-auto",
              activeStrip === "video"
                ? "opacity-100 transition-opacity duration-250 delay-[350ms]"
                : "opacity-0 pointer-events-none transition-opacity duration-100 delay-0"
            )}
          >
            <div
              className="flex items-center px-4 pb-2 overflow-hidden gap-3 border-b border-neutral-800/80 shrink-0"
              aria-hidden="true"
            >
              {SPROCKET_INDICES.map((i) => (
                <div
                  key={`video-top-sprocket-${i}`}
                  className="h-2 w-1.5 shrink-0 rounded-xs bg-neutral-700/80 border border-neutral-600/30"
                />
              ))}
            </div>

            <Marquee
              speed={40}
              gap="0.875rem"
              fade={false}
              pauseOnHover
              paused={isAnyModalOpen}
              className="w-full py-1 my-auto"
            >
              {videoItems.map((item) => (
                <button
                  key={`video-${item.id}`}
                  type="button"
                  onClick={() => setActiveVideo(item)}
                  aria-label={`播放视频：${item.title}`}
                  className="relative block h-28 w-40 sm:h-32 sm:w-48 shrink-0 overflow-hidden rounded-xs border-2 border-neutral-800 bg-neutral-950 group/frame transition-all duration-300 hover:border-neutral-500 hover:scale-[1.02] cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                >
                  <Image
                    src={item.imageSrc}
                    alt={item.title}
                    fill
                    sizes="(max-width: 640px) 160px, 192px"
                    loading="lazy"
                    className="object-cover transition-transform duration-500 group-hover/frame:scale-105"
                    decoding="async"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent sm:bg-black/45 opacity-0 group-hover/frame:opacity-100 group-focus-visible/frame:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity duration-200 flex flex-col justify-end p-2">
                    <div className="flex items-center gap-1.5 text-white">
                      <div className="flex size-5.5 items-center justify-center rounded-full bg-white/90 text-neutral-900 shadow-sm shrink-0">
                        <Play className="size-2.5 fill-current ml-0.5" aria-hidden="true" />
                      </div>
                      <span className="text-xs font-sans font-medium line-clamp-1 drop-shadow-sm">
                        {item.title}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </Marquee>

            <div
              className="flex items-center px-4 pt-2 overflow-hidden gap-3 border-t border-neutral-800/80 shrink-0"
              aria-hidden="true"
            >
              {SPROCKET_INDICES.map((i) => (
                <div
                  key={`video-bottom-sprocket-${i}`}
                  className="h-2 w-1.5 shrink-0 rounded-xs bg-neutral-700/80 border border-neutral-600/30"
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => activeStrip !== "video" && setActiveStrip("video")}
            aria-label="展开视频胶卷"
            inert={activeStrip === "video"}
            tabIndex={activeStrip === "video" ? -1 : 0}
            className={cn(
              "w-13 sm:w-16 h-full absolute left-0 top-0 flex flex-col items-center justify-between py-4 select-none z-20 cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-blue-400",
              activeStrip === "video"
                ? "opacity-0 pointer-events-none transition-opacity duration-100 delay-0"
                : "opacity-100 pointer-events-auto transition-opacity duration-250 delay-[250ms]"
            )}
          >
            <div
              className="absolute top-1/2 -translate-y-1/2 -right-1 w-1.5 h-9 bg-neutral-950/80 rounded-r-xs pointer-events-none"
              aria-hidden="true"
            />
            <div
              className="w-8 h-2 rounded-full bg-neutral-700 border border-neutral-600 shadow-inner shrink-0 flex items-center justify-center"
              aria-hidden="true"
            >
              <div className="w-2 h-1 rounded-full bg-neutral-900" />
            </div>
            <span className="my-auto text-sm sm:text-[0.9375rem] font-sans font-bold tracking-[0.3em] text-neutral-300 group-hover:text-white transition-colors [writing-mode:vertical-rl] select-none">
              视频
            </span>
            <div
              className="w-8 h-2 rounded-full bg-neutral-700 border border-neutral-600 shadow-inner shrink-0 flex items-center justify-center"
              aria-hidden="true"
            >
              <div className="w-2 h-1 rounded-full bg-neutral-900" />
            </div>
          </button>
        </div>

        {/* ==================== 2. 右侧：照片胶卷 ==================== */}
        <div
          className={cn(
            "h-full rounded-2xl select-none relative overflow-hidden [contain:layout_paint] transition-[flex-grow,width,border-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
            activeStrip === "photo"
              ? "flex-1 min-w-0 bg-neutral-900 border border-neutral-800 shadow-md group cursor-default"
              : "w-13 sm:w-16 shrink-0 bg-gradient-to-b from-neutral-800 via-neutral-900 to-neutral-950 border border-neutral-700/80 hover:border-neutral-500"
          )}
        >
          <div
            inert={activeStrip !== "photo"}
            className={cn(
              "h-full w-[1400px] absolute right-0 top-0 flex flex-col justify-between py-3 pointer-events-auto",
              activeStrip === "photo"
                ? "opacity-100 transition-opacity duration-250 delay-[350ms]"
                : "opacity-0 pointer-events-none transition-opacity duration-100 delay-0"
            )}
          >
            <div
              className="flex justify-end items-center px-4 pb-2 overflow-hidden gap-3 border-b border-neutral-800/80 shrink-0"
              aria-hidden="true"
            >
              {SPROCKET_INDICES.map((i) => (
                <div
                  key={`photo-top-sprocket-${i}`}
                  className="h-2 w-1.5 shrink-0 rounded-xs bg-neutral-700/80 border border-neutral-600/30"
                />
              ))}
            </div>

            <Marquee
              speed={32}
              gap="0.875rem"
              fade={false}
              repeat={3}
              pauseOnHover
              paused={isAnyModalOpen}
              className="w-full py-1 my-auto"
            >
              {randomPhotos.map((card) => (
                <button
                  key={`photo-${card.projectId}-${card.photoIndex}`}
                  type="button"
                  onClick={() => handleOpenGeneralGallery(card)}
                  aria-label={`打开摄影画廊查看 ${card.projectTitle}`}
                  className="relative block h-28 w-38 sm:h-32 sm:w-44 shrink-0 overflow-hidden rounded-xs border-2 border-neutral-800 bg-neutral-950 group/frame transition-all duration-300 hover:border-neutral-400 hover:scale-[1.02] cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                >
                  <Image
                    src={card.thumbSrc}
                    alt={card.projectTitle}
                    fill
                    sizes="(max-width: 640px) 152px, 176px"
                    className="object-cover transition-transform duration-500 group-hover/frame:scale-105"
                    decoding="async"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent opacity-0 group-hover/frame:opacity-100 group-focus-visible/frame:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity duration-200 flex flex-col justify-end p-2.5">
                    <span className="text-xs font-sans font-medium text-white line-clamp-1 drop-shadow-sm">
                      {card.projectTitle}
                    </span>
                  </div>
                </button>
              ))}
            </Marquee>

            <div
              className="flex justify-end items-center px-4 pt-2 overflow-hidden gap-3 border-t border-neutral-800/80 shrink-0"
              aria-hidden="true"
            >
              {SPROCKET_INDICES.map((i) => (
                <div
                  key={`photo-bottom-sprocket-${i}`}
                  className="h-2 w-1.5 shrink-0 rounded-xs bg-neutral-700/80 border border-neutral-600/30"
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => activeStrip !== "photo" && setActiveStrip("photo")}
            aria-label="展开照片胶卷"
            inert={activeStrip === "photo"}
            tabIndex={activeStrip === "photo" ? -1 : 0}
            className={cn(
              "w-13 sm:w-16 h-full absolute right-0 top-0 flex flex-col items-center justify-between py-4 select-none z-20 cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-blue-400",
              activeStrip === "photo"
                ? "opacity-0 pointer-events-none transition-opacity duration-100 delay-0"
                : "opacity-100 pointer-events-auto transition-opacity duration-250 delay-[250ms]"
            )}
          >
            <div
              className="absolute top-1/2 -translate-y-1/2 -left-1 w-1.5 h-9 bg-neutral-950/80 rounded-l-xs pointer-events-none"
              aria-hidden="true"
            />
            <div
              className="w-8 h-2 rounded-full bg-neutral-700 border border-neutral-600 shadow-inner shrink-0 flex items-center justify-center"
              aria-hidden="true"
            >
              <div className="w-2 h-1 rounded-full bg-neutral-900" />
            </div>
            <span className="my-auto text-sm sm:text-[0.9375rem] font-sans font-bold tracking-[0.3em] text-neutral-300 group-hover:text-white transition-colors [writing-mode:vertical-rl] select-none">
              照片
            </span>
            <div
              className="w-8 h-2 rounded-full bg-neutral-700 border border-neutral-600 shadow-inner shrink-0 flex items-center justify-center"
              aria-hidden="true"
            >
              <div className="w-2 h-1 rounded-full bg-neutral-900" />
            </div>
          </button>
        </div>
      </div>

      {/* ==================== 3. 总照片墙画廊 & GPU FLIP 无极缩放灯箱 ==================== */}
      <ModalShell
        open={isGalleryOpen}
        onOpenChange={(open) => {
          if (!open) {
            resetPhoto();
            setShowReturnHint(false);
            setIsGalleryOpen(false);
          }
        }}
        ariaLabelledBy={galleryTitleId}
        pauseBackgroundMedia
        className="fixed inset-0 m-0 h-dvh w-screen max-h-none max-w-none border-0 bg-neutral-50/[0.98] dark:bg-[#0c0c0c]/[0.98] p-0 text-neutral-900 dark:text-neutral-100 open:flex flex-col select-none overflow-hidden transition-colors backdrop:bg-neutral-50/[0.98] dark:backdrop:bg-[#0c0c0c]/[0.98]"
      >
        {isGalleryOpen && (
          <div
            onClick={() => setIsGalleryOpen(false)}
            className="flex-1 w-full min-h-0 flex flex-col items-center justify-between pt-5 px-5 pb-5 sm:pt-8 sm:px-8 sm:pb-8 overflow-hidden"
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
                  onClick={() => setIsGalleryOpen(false)}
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
                        onClick={() => {
                          handleUserActivity();
                          openPhoto(img.id);
                        }}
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
                <AnimatePresence>
                  {showReturnHint && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.85, y: 6 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.85, y: 6 }}
                      transition={{ duration: 0.25 }}
                      aria-hidden="true"
                      className="relative mb-2 mr-1 flex flex-col items-center select-none pointer-events-none"
                    >
                      <span className="text-xs font-sans font-semibold text-blue-600 dark:text-[#3b82f6] tracking-wide whitespace-nowrap drop-shadow-xs">
                        点击返回
                      </span>
                      <svg
                        width="36"
                        height="36"
                        viewBox="0 0 36 36"
                        fill="none"
                        aria-hidden="true"
                        className="text-blue-600 dark:text-[#3b82f6] mt-0.5 ml-3 select-none"
                      >
                        <path
                          d="M6 6 C 16 6, 28 14, 30 31"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                        <path
                          d="M23 26 C 27 29, 29 30, 30 31"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                        <path
                          d="M32 23 C 32 26, 31 29, 30 31"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  type="button"
                  onClick={() => {
                    setShowReturnHint(false);
                    setIsGalleryOpen(false);
                  }}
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

      {/* ==================== 4. 视频项目播放弹窗 ==================== */}
      <ModalShell
        open={activeVideo !== null}
        onOpenChange={(open) => {
          if (!open) setActiveVideo(null);
        }}
        ariaLabelledBy={videoTitleId}
        pauseBackgroundMedia
        className="fixed inset-0 m-auto w-[min(92vw,920px)] max-h-[90dvh] rounded-2xl border border-neutral-200/90 dark:border-neutral-700/80 bg-white dark-surface-3 p-0 text-neutral-900 dark:text-neutral-100 shadow-[0_24px_64px_rgba(0,0,0,0.35)] overflow-hidden open:flex flex-col select-none backdrop:bg-black/65 backdrop:backdrop-blur-xs"
      >
        {activeVideo && (
          <motion.div
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={
              shouldReduceMotion
                ? { duration: 0.12 }
                : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
            }
            className="flex flex-col min-h-0 max-h-[90dvh] w-full font-sans"
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-3.5 border-b border-neutral-200/80 dark:border-neutral-800/80 shrink-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <h2
                  id={videoTitleId}
                  className="text-sm sm:text-base font-bold tracking-tight truncate text-neutral-900 dark:text-neutral-100"
                >
                  {activeVideo.title}
                </h2>
                <a
                  href={activeVideo.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={
                    activeVideo.platform === "bilibili"
                      ? "前往 Bilibili 原页面"
                      : "前往 Vimeo 原页面"
                  }
                  title={
                    activeVideo.platform === "bilibili"
                      ? "前往 Bilibili 原页面"
                      : "前往 Vimeo 原页面"
                  }
                  className="relative inline-flex items-center justify-center size-7 sm:size-8 rounded-full shrink-0 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors after:content-[''] after:absolute after:-inset-2 sm:after:-inset-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400"
                >
                  <ExternalLink className="size-3.5 sm:size-4" aria-hidden="true" />
                </a>
              </div>

              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                aria-label="关闭视频弹窗"
                title="关闭"
                className="relative flex items-center justify-center size-8 sm:size-9 rounded-full shrink-0 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer after:content-[''] after:absolute after:-inset-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400"
              >
                <X className="size-4 sm:size-5" aria-hidden="true" />
              </button>
            </div>

            <div className="w-full aspect-video bg-black shrink-0 relative">
              {activeVideoEmbedUrl ? (
                <iframe
                  key={activeVideo.id}
                  src={activeVideoEmbedUrl}
                  title={activeVideo.title}
                  className="size-full border-0"
                  allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              ) : (
                <div className="size-full flex flex-col items-center justify-center gap-3 p-6 text-center text-neutral-300">
                  <p className="text-sm">当前视频无法内嵌播放</p>
                  <a
                    href={activeVideo.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white text-neutral-900 px-3.5 py-2 text-xs font-medium hover:bg-neutral-200 transition-colors"
                  >
                    <span>打开原页面</span>
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>

            <div className="py-3.5 sm:py-4 overflow-y-auto min-h-0">
              <div
                ref={videoPlaylistRef}
                className="flex gap-2.5 overflow-x-auto px-3.5 sm:px-5 pb-1 no-scrollbar scroll-fade-x"
              >
                {otherVideos.map((item) => (
                  <button
                    key={`modal-video-${item.id}`}
                    type="button"
                    onClick={() => setActiveVideo(item)}
                    aria-label={`切换播放：${item.title}`}
                    className="group/playlist w-36 sm:w-44 shrink-0 text-left space-y-1.5 cursor-pointer rounded-lg p-1 transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800/70 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400"
                  >
                    <div className="relative aspect-video w-full overflow-hidden rounded-md border border-neutral-200/80 dark:border-neutral-700/80 bg-neutral-950">
                      <Image
                        src={item.imageSrc}
                        alt={item.title}
                        fill
                        sizes="176px"
                        loading="lazy"
                        className="object-cover transition-transform duration-300 group-hover/playlist:scale-105"
                        decoding="async"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/25 [@media(hover:none)]:bg-black/15 opacity-0 group-hover/playlist:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity">
                        <div className="flex size-7 items-center justify-center rounded-full bg-white/95 text-neutral-900 shadow-sm">
                          <Play className="size-3 fill-current ml-0.5" aria-hidden="true" />
                        </div>
                      </div>
                    </div>
                    <p className="text-xs font-medium text-neutral-800 dark:text-neutral-200 line-clamp-1">
                      {item.title}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </ModalShell>
    </>
  );
}
