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
import dynamic from "next/dynamic";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { Play, X, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { Marquee } from "@/components/ui/beui/marquee";
import { ModalShell } from "@/components/ui/modal-shell";
import { type ProjectItem } from "@/data/site-content";
import {
  getRandomSixPhotos,
  DEFAULT_SIX_PHOTOS,
  type FilmPhotoCard,
} from "@/data/photography-filmstrip.generated";
import type { GalleryOpenRequest } from "./PhotoGalleryModal";

const LazyPhotoGalleryModal = dynamic(
  () => import("./PhotoGalleryModal").then((m) => m.PhotoGalleryModal),
  { ssr: false }
);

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

function prefetchGalleryChunk() {
  void import("./PhotoGalleryModal");
}

export function DualFilmAccordion({ videoItems, className }: DualFilmAccordionProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoTitleId = useId();
  const videoPlaylistRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  const [activeStrip, setActiveStrip] = useState<"video" | "photo">("video");
  const [isInView, setIsInView] = useState(true);
  const randomPhotos = useRandomSixPhotos();
  const [activeVideo, setActiveVideo] = useState<ProjectItem | null>(null);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [hasOpenedGallery, setHasOpenedGallery] = useState(false);
  const [galleryRequest, setGalleryRequest] = useState<GalleryOpenRequest | null>(null);
  const requestNonceRef = useRef(0);

  // 监测胶卷组件是否处于视口内：滚出视口时自动暂停跑马灯合成动画
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsInView(entry.isIntersecting),
      { rootMargin: "120px 0px", threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const openGalleryWithRequest = useCallback(
    (category: "all" | "tws" | "personal", targetPhotoId: string | null) => {
      requestNonceRef.current += 1;
      setHasOpenedGallery(true);
      setIsGalleryOpen(true);
      setGalleryRequest({
        nonce: requestNonceRef.current,
        category,
        targetPhotoId,
      });
    },
    []
  );

  // 监听外部事件（如工作板块 TodayWellSpent「👀 看看照片」）
  useEffect(() => {
    const handleOpenGalleryEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ category?: "all" | "tws" | "personal" }>;
      openGalleryWithRequest(customEvent.detail?.category || "tws", null);
    };
    window.addEventListener("open-gallery", handleOpenGalleryEvent);
    return () => window.removeEventListener("open-gallery", handleOpenGalleryEvent);
  }, [openGalleryWithRequest]);

  const handleOpenGeneralGallery = useCallback(
    (card?: FilmPhotoCard) => {
      const targetId = card ? `${card.projectId}-${card.photoIndex}` : null;
      openGalleryWithRequest("all", targetId);
    },
    [openGalleryWithRequest]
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
        for (const entry of entries) {
          if (entry.target === first) {
            scroller.classList.toggle("more-start", !entry.isIntersecting);
          }
          if (entry.target === last) {
            scroller.classList.toggle("more-end", !entry.isIntersecting);
          }
        }
      },
      { root: scroller, threshold: 0.99 }
    );
    observer.observe(first);
    observer.observe(last);
    return () => observer.disconnect();
  }, [activeVideo]);

  const activeVideoEmbedUrl = activeVideo ? getVideoEmbedUrl(activeVideo) : null;
  const otherVideos = useMemo(
    () => (activeVideo ? videoItems.filter((item) => item.id !== activeVideo.id) : []),
    [videoItems, activeVideo]
  );

  const isAnyModalOpen = isGalleryOpen || activeVideo !== null;

  return (
    <>
      <div
        ref={rootRef}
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
            <div className="px-4 pb-2 border-b border-neutral-800/80 shrink-0" aria-hidden="true">
              <div className="w-full film-sprocket-rail" />
            </div>

            <Marquee
              speed={40}
              gap="0.875rem"
              fade={false}
              pauseOnHover
              paused={isAnyModalOpen || !isInView || activeStrip !== "video"}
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

            <div className="px-4 pt-2 border-t border-neutral-800/80 shrink-0" aria-hidden="true">
              <div className="w-full film-sprocket-rail" />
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
            <div className="px-4 pb-2 border-b border-neutral-800/80 shrink-0" aria-hidden="true">
              <div className="w-full film-sprocket-rail" />
            </div>

            <Marquee
              speed={32}
              gap="0.875rem"
              fade={false}
              repeat={3}
              pauseOnHover
              paused={isAnyModalOpen || !isInView || activeStrip !== "photo"}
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
                    loading="lazy"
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

            <div className="px-4 pt-2 border-t border-neutral-800/80 shrink-0" aria-hidden="true">
              <div className="w-full film-sprocket-rail" />
            </div>
          </div>

          <button
            type="button"
            onPointerEnter={prefetchGalleryChunk}
            onFocus={prefetchGalleryChunk}
            onClick={() => {
              prefetchGalleryChunk();
              if (activeStrip !== "photo") setActiveStrip("photo");
            }}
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

      {/* ==================== 3. 按需懒加载总照片墙画廊 & 灯箱 ==================== */}
      {hasOpenedGallery && (
        <LazyPhotoGalleryModal
          open={isGalleryOpen}
          request={galleryRequest}
          onOpenChange={setIsGalleryOpen}
        />
      )}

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
