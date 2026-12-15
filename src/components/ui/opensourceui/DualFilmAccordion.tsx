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
import { cn, getThumbSrc } from "@/lib/utils";
import { Marquee } from "@/components/ui/beui/marquee";
import { type ProjectItem } from "@/data/portfolio-data";
import { getPhotoDimensions } from "@/data/photo-dimensions";
import {
  photoProjects,
  getRandomSixPhotos,
  DEFAULT_SIX_PHOTOS,
  type FilmPhotoCard,
  type PhotoProject,
} from "@/data/photography-data";
import {
  ImageViewer,
  ImageViewerGallery,
  ImageViewerThumbnail,
  ImageViewerContent,
  ImageViewerCounter,
  ImageViewerClose,
  ImageViewerPrevious,
  ImageViewerCaption,
  ImageViewerNext,
  type LightboxImage,
} from "@/components/ui/beui/morphing-lightbox";

// 客户端安全快照（彻底解决 SSR/Hydration mismatch，同时保证每次刷新页面随机 6 张）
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

// 一级胶囊横向手风琴弹性过渡（与工作板块 EXPAND_TRANSITION: bounce 0.32 同款参数）
const PILL_SPRING: Transition = {
  type: "spring",
  duration: 0.58,
  bounce: 0.32,
};

// 分批无限加载步长
const BATCH_SIZE = 36;

const MAIN_CATEGORIES = [
  { id: "all" as const, label: "全部" },
  { id: "tws" as const, label: "TodayWellSpent" },
  { id: "personal" as const, label: "个人摄影" },
];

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

function isOutsideDialog(
  e: React.PointerEvent<HTMLDialogElement>,
  dialog: HTMLDialogElement
): boolean {
  const r = dialog.getBoundingClientRect();
  return (
    e.clientX < r.left ||
    e.clientX > r.right ||
    e.clientY < r.top ||
    e.clientY > r.bottom
  );
}

export function DualFilmAccordion({
  videoItems,
  className,
}: DualFilmAccordionProps) {
  const galleryTitleId = useId();
  const videoTitleId = useId();
  const galleryDialogRef = useRef<HTMLDialogElement>(null);
  const videoDialogRef = useRef<HTMLDialogElement>(null);
  const videoPlaylistRef = useRef<HTMLDivElement>(null);
  const videoPressedOutsideRef = useRef(false);
  const shouldReduceMotion = useReducedMotion();
  const mainTabRefs = useRef<Record<"all" | "tws" | "personal", HTMLButtonElement | null>>({
    all: null,
    tws: null,
    personal: null,
  });
  // 当前展开的胶卷："video" 或 "photo"
  const [activeStrip, setActiveStrip] = useState<"video" | "photo">("video");

  // 胶卷随机 6 张代表作（通过 useSyncExternalStore 杜绝水合不一致）
  const randomPhotos = useRandomSixPhotos();

  // 当前在项目弹窗播放的视频
  const [activeVideo, setActiveVideo] = useState<ProjectItem | null>(null);

  // 多级画廊状态
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);

  // 一级分类："all" | "tws" | "personal"
  const [mainCategory, setMainCategory] = useState<"all" | "tws" | "personal">("all");
  // 二级分类
  const [twsSubCategory, setTwsSubCategory] = useState<string>("all");

  // 流式分批渲染上限
  const [renderLimit, setRenderLimit] = useState(BATCH_SIZE);

  // 照片墙滚动容器与流式加载触底哨兵
  const galleryScrollContainerRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // 移动端停留超 5s 提示手绘箭头
  const [showReturnHint, setShowReturnHint] = useState(false);

  // 用户交互时隐藏提示
  const handleUserActivity = useCallback(() => {
    setShowReturnHint(false);
  }, []);

  // 当前在 beUI ImageViewer 中打开的照片 ID（null 为相册网格模式）
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);
  // 从主页照片胶卷点击缩略图进入画廊后需要自动滚动定位的目标照片 ID
  const [pendingScrollPhotoId, setPendingScrollPhotoId] = useState<string | null>(null);

  // 全屏相册或视频弹窗开启时全局事件通知（暂停背景首屏视频解码与 Three.js 动画循环，节省 GPU/CPU）
  useEffect(() => {
    const isModalOpen = isGalleryOpen || activeVideo !== null;
    window.dispatchEvent(
      new CustomEvent("gallery-visibility-change", {
        detail: { isOpen: isModalOpen },
      })
    );
    if (typeof document !== "undefined") {
      document.body.dataset.galleryOpen = isModalOpen ? "true" : "false";
    }
  }, [isGalleryOpen, activeVideo]);

  // 监听画廊打开状态以启动/清除 5 秒提示计时器
  useEffect(() => {
    if (!isGalleryOpen) return;

    const timer = setTimeout(() => {
      setShowReturnHint(true);
    }, 5000);

    return () => {
      clearTimeout(timer);
    };
  }, [isGalleryOpen, activePhotoId]);

  // 一级胶囊切换处理（与列表同帧原子切换，避免延迟错位导致的多帧网格下推）
  const handleSelectMainCategory = useCallback(
    (catId: "all" | "tws" | "personal") => {
      setMainCategory(catId);
      setTwsSubCategory("all");
      setRenderLimit(BATCH_SIZE);
      galleryScrollContainerRef.current?.scrollTo({ top: 0, behavior: "instant" });
      setShowReturnHint(false);
      setActivePhotoId(null);
    },
    []
  );

  // 二级胶囊切换处理
  const handleSelectTwsSubCategory = useCallback((subId: string) => {
    setTwsSubCategory(subId);
    setRenderLimit(BATCH_SIZE);
    galleryScrollContainerRef.current?.scrollTo({ top: 0, behavior: "instant" });
    setShowReturnHint(false);
    setActivePhotoId(null);
  }, []);

  // 切换胶卷展开项（依靠绝对锚定 + 容器 overflow-hidden 实现水平平滑物理裁切，绝无任何拉伸形变）
  const handleSwitchStrip = (target: "video" | "photo") => {
    if (activeStrip === target) return;
    setActiveStrip(target);
  };

  // 监听外部事件（例如工作板块 TodayWellSpent 的「👀 看看照片」按钮）
  useEffect(() => {
    const handleOpenGalleryEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ category?: "all" | "tws" | "personal" }>;
      setIsGalleryOpen(true);
      const cat = customEvent.detail?.category || "tws";
      handleSelectMainCategory(cat);
      setActivePhotoId(null);
    };

    window.addEventListener("open-gallery", handleOpenGalleryEvent);
    return () => {
      window.removeEventListener("open-gallery", handleOpenGalleryEvent);
    };
  }, [handleSelectMainCategory]);

  // 各分类全量照片总数（动态计算，保持与素材数据实时同步）
  const photoCounts = useMemo(() => {
    let all = 0;
    let tws = 0;
    let personal = 0;
    for (const proj of photoProjects) {
      const len = proj.photos.length;
      all += len;
      if (proj.group === "tws") tws += len;
      if (proj.group === "personal") personal += len;
    }
    return { all, tws, personal };
  }, []);

  // 计算当前分类下需要展示的照片列表（与选中分类同步切换）
  const displayPhotos = useMemo(() => {
    const list: { project: PhotoProject; src: string; indexInProject: number }[] = [];

    let filteredProjects: PhotoProject[] = [];
    if (mainCategory === "all") {
      filteredProjects = photoProjects;
    } else if (mainCategory === "personal") {
      filteredProjects = photoProjects.filter((p) => p.group === "personal");
    } else if (mainCategory === "tws") {
      if (twsSubCategory === "all") {
        filteredProjects = photoProjects.filter((p) => p.group === "tws");
      } else {
        filteredProjects = photoProjects.filter((p) => p.id === twsSubCategory);
      }
    }

    for (const proj of filteredProjects) {
      proj.photos.forEach((src, idx) => {
        list.push({ project: proj, src, indexInProject: idx });
      });
    }
    return list;
  }, [mainCategory, twsSubCategory]);

  // 转为 beUI ImageViewer 所需的图片列表（缩略图用 WebP、放大视图用原图及精确宽高）
  const viewerImages = useMemo<LightboxImage[]>(() => {
    return displayPhotos.map((item) => {
      const [width, height] = getPhotoDimensions(item.src);
      return {
        id: `${item.project.id}-${item.indexInProject}`,
        src: item.src,
        thumbnailSrc: getThumbSrc(item.src),
        alt: `${item.project.title} #${item.indexInProject + 1}`,
        width,
        height,
        caption: item.project.title,
      };
    });
  }, [displayPhotos]);

  const visibleViewerImages = useMemo(() => {
    return viewerImages.slice(0, renderLimit);
  }, [viewerImages, renderLimit]);

  const activePhotoIndex = useMemo(() => {
    if (!activePhotoId) return null;
    const idx = viewerImages.findIndex((item) => item.id === activePhotoId);
    return idx >= 0 ? idx : null;
  }, [activePhotoId, viewerImages]);

  // 哨兵触底加载监听
  useEffect(() => {
    if (!isGalleryOpen || activePhotoId !== null) return;
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setRenderLimit((prev) => {
            if (prev >= viewerImages.length) return prev;
            return Math.min(prev + BATCH_SIZE, viewerImages.length);
          });
        }
      },
      {
        root: galleryScrollContainerRef.current,
        rootMargin: "300px",
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [isGalleryOpen, activePhotoId, viewerImages.length]);

  // 滚动触底流式加载
  const handleGalleryScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      handleUserActivity();
      const target = e.currentTarget;
      if (target.scrollHeight - target.scrollTop - target.clientHeight < 600) {
        setRenderLimit((prev) => {
          if (prev >= viewerImages.length) return prev;
          return Math.min(prev + BATCH_SIZE, viewerImages.length);
        });
      }
    },
    [viewerImages.length, handleUserActivity]
  );

  // 从主页照片胶卷点击任意图片：进入总照片墙网格并定位到所点击的照片位置
  const handleOpenGeneralGallery = useCallback(
    (card?: FilmPhotoCard) => {
      setIsGalleryOpen(true);
      setMainCategory("all");
      setTwsSubCategory("all");
      setShowReturnHint(false);
      setActivePhotoId(null);

      let nextLimit = BATCH_SIZE;
      let targetId: string | null = null;
      if (card) {
        targetId = `${card.projectId}-${card.photoIndex}`;
        let flatIdx = 0;
        let foundIdx = -1;
        for (const proj of photoProjects) {
          for (let i = 0; i < proj.photos.length; i++) {
            if (proj.id === card.projectId && i === card.photoIndex) {
              foundIdx = flatIdx;
            }
            flatIdx++;
          }
        }
        if (foundIdx >= 0) {
          nextLimit = Math.max(BATCH_SIZE, Math.min(flatIdx, foundIdx + 16));
        }
      }

      setRenderLimit(nextLimit);
      setPendingScrollPhotoId(targetId);
    },
    []
  );

  // 打开画廊后在布局就绪时滚动定位到胶卷所点击的图片
  useEffect(() => {
    if (!isGalleryOpen || !pendingScrollPhotoId) return;
    let cancelled = false;
    const raf1 = requestAnimationFrame(() => {
      if (cancelled) return;
      const container = galleryScrollContainerRef.current;
      const cardEl = container?.querySelector<HTMLElement>(
        `[data-photo-id="${pendingScrollPhotoId}"]`
      );
      if (cardEl) {
        cardEl.scrollIntoView({ block: "center", behavior: "instant" });
        setPendingScrollPhotoId(null);
      }
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
    };
  }, [isGalleryOpen, pendingScrollPhotoId, visibleViewerImages]);

  // ImageViewer 内切换或关闭图片时，同步扩展网格分批上限并保证目标缩略图位于可视区
  const handleViewerValueChange = useCallback(
    (nextId: string | null) => {
      handleUserActivity();
      setActivePhotoId(nextId);
      if (!nextId) return;
      const nextIdx = viewerImages.findIndex((item) => item.id === nextId);
      if (nextIdx >= 0 && nextIdx >= renderLimit - 4) {
        setRenderLimit((prev) =>
          Math.max(prev, Math.min(nextIdx + BATCH_SIZE, viewerImages.length))
        );
      }
      requestAnimationFrame(() => {
        const container = galleryScrollContainerRef.current;
        if (!container) return;
        const cardEl = container.querySelector<HTMLElement>(`[data-photo-id="${nextId}"]`);
        cardEl?.scrollIntoView({ block: "nearest", behavior: "instant" });
      });
    },
    [viewerImages, renderLimit, handleUserActivity]
  );

  // 同步原生 <dialog> 模态开关状态（Level 2 画廊网格）
  useEffect(() => {
    const dialog = galleryDialogRef.current;
    if (!dialog) return;
    if (isGalleryOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isGalleryOpen]);

  useEffect(() => {
    const videoDialog = videoDialogRef.current;
    if (!videoDialog) return;
    if (activeVideo) {
      if (!videoDialog.open) {
        videoDialog.showModal();
      }
    } else if (videoDialog.open) {
      videoDialog.close();
    }
  }, [activeVideo]);

  // 视频弹窗底部横向列表左右渐隐提示（不支持 CSS scroll() timeline 的浏览器降级为 IntersectionObserver）
  useEffect(() => {
    const scroller = videoPlaylistRef.current;
    if (!scroller || !activeVideo) return;

    scroller.classList.remove("more-start", "more-end");

    if (typeof CSS !== "undefined" && CSS.supports("animation-timeline", "scroll()")) {
      return;
    }

    const first = scroller.firstElementChild;
    const last = scroller.lastElementChild;
    if (!first || !last) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, intersectionRatio } of entries) {
          if (target === first) {
            scroller.classList.toggle("more-start", intersectionRatio < 1);
          }
          if (target === last) {
            scroller.classList.toggle("more-end", intersectionRatio < 1);
          }
        }
      },
      { root: scroller, threshold: 1, rootMargin: "1px" }
    );
    observer.observe(first);
    observer.observe(last);

    return () => {
      observer.disconnect();
    };
  }, [activeVideo]);

  // 仅在大图查看模式下预加载相邻上一张与下一张的高清原图
  useEffect(() => {
    if (!isGalleryOpen || activePhotoIndex === null) return;
    const neighbors = [activePhotoIndex - 1, activePhotoIndex + 1];
    for (const i of neighbors) {
      const target = viewerImages[i];
      if (target) {
        const img = new window.Image();
        img.src = target.src;
      }
    }
  }, [isGalleryOpen, activePhotoIndex, viewerImages]);

  const handleDialogClose = useCallback(() => {
    setActivePhotoId(null);
    setShowReturnHint(false);
    setIsGalleryOpen(false);
  }, []);

  const handleMainTabKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
      let nextIndex: number | null = null;
      if (e.key === "ArrowRight") {
        nextIndex = (idx + 1) % MAIN_CATEGORIES.length;
      } else if (e.key === "ArrowLeft") {
        nextIndex = (idx - 1 + MAIN_CATEGORIES.length) % MAIN_CATEGORIES.length;
      } else if (e.key === "Home") {
        nextIndex = 0;
      } else if (e.key === "End") {
        nextIndex = MAIN_CATEGORIES.length - 1;
      }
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

  return (
    <>
      {/* 
        双胶卷手风琴主体容器：
        左右两个胶卷常驻于 DOM 中，通过 layout 宽度插值实现真实推拉回弹，
        内部元素通过绝对尺寸固定，杜绝收缩时的横向非等比形变拉扁！
      */}
      <div
        className={cn(
          "w-full h-[216px] sm:h-[246px] flex items-stretch gap-2.5 sm:gap-3.5 select-none font-mono py-1 px-0.5",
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
          {/* 展开状态的 35mm 视频胶片带：完全展开后再渐显 (delay-[350ms])，避免半路展开卡片重叠闪烁 */}
          <div
            inert={activeStrip !== "video"}
            className={cn(
              "h-full w-[1400px] absolute left-0 top-0 flex flex-col justify-between py-3 pointer-events-auto",
              activeStrip === "video"
                ? "opacity-100 transition-opacity duration-250 delay-[350ms]"
                : "opacity-0 pointer-events-none transition-opacity duration-100 delay-0"
            )}
          >
            {/* 顶部齿孔条 */}
            <div className="flex items-center px-4 pb-2 overflow-hidden gap-3 border-b border-neutral-800/80 shrink-0" aria-hidden="true">
              {Array.from({ length: 48 }).map((_, i) => (
                <div
                  key={`video-top-sprocket-${i}`}
                  className="h-2 w-1.5 shrink-0 rounded-xs bg-neutral-700/80 border border-neutral-600/30"
                />
              ))}
            </div>

            {/* 视频卡片无限循环滚动轨道（复用 beUI Marquee 组件，弹窗开启时暂停后台滚动） */}
            <Marquee
              speed={40}
              gap="0.875rem"
              fade={false}
              pauseOnHover
              paused={isGalleryOpen || activeVideo !== null}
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
                    src={getThumbSrc(item.imageSrc)}
                    alt={item.title}
                    fill
                    sizes="(max-width: 640px) 160px, 192px"
                    loading="lazy"
                    className="object-cover transition-transform duration-500 group-hover/frame:scale-105"
                    decoding="async"
                    onError={(e) => {
                      const t = e.currentTarget as HTMLImageElement;
                      if (t.src !== item.imageSrc) t.src = item.imageSrc;
                    }}
                  />

                  {/* 暗色浮层（触屏设备默认呈现紧凑左下角播放标与标题，桌面悬浮显示） */}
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

            {/* 底部齿孔条 */}
            <div className="flex items-center px-4 pt-2 overflow-hidden gap-3 border-t border-neutral-800/80 shrink-0" aria-hidden="true">
              {Array.from({ length: 48 }).map((_, i) => (
                <div
                  key={`video-bottom-sprocket-${i}`}
                  className="h-2 w-1.5 shrink-0 rounded-xs bg-neutral-700/80 border border-neutral-600/30"
                />
              ))}
            </div>
          </div>

          {/* 收起状态的刚性立体暗盒按钮：键盘可达且严格锁死尺寸在最左侧 */}
          <button
            type="button"
            onClick={() => handleSwitchStrip("video")}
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
            {/* 胶卷引带舌片（右侧微凸） */}
            <div className="absolute top-1/2 -translate-y-1/2 -right-1 w-1.5 h-9 bg-neutral-950/80 rounded-r-xs pointer-events-none" aria-hidden="true" />

            {/* 顶部金属转钮 */}
            <div className="w-8 h-2 rounded-full bg-neutral-700 border border-neutral-600 shadow-inner shrink-0 flex items-center justify-center" aria-hidden="true">
              <div className="w-2 h-1 rounded-full bg-neutral-900" />
            </div>

            {/* 纯净竖排大字：视频 */}
            <span className="my-auto text-sm sm:text-[0.9375rem] font-sans font-bold tracking-[0.3em] text-neutral-300 group-hover:text-white transition-colors [writing-mode:vertical-rl] select-none">
              视频
            </span>

            {/* 底部金属转钮 */}
            <div className="w-8 h-2 rounded-full bg-neutral-700 border border-neutral-600 shadow-inner shrink-0 flex items-center justify-center" aria-hidden="true">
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
          {/* 展开状态的 35mm 照片胶片带：固定右对齐 (right-0)，完全展开后再渐显 (delay-[350ms]) */}
          <div
            inert={activeStrip !== "photo"}
            className={cn(
              "h-full w-[1400px] absolute right-0 top-0 flex flex-col justify-between py-3 pointer-events-auto",
              activeStrip === "photo"
                ? "opacity-100 transition-opacity duration-250 delay-[350ms]"
                : "opacity-0 pointer-events-none transition-opacity duration-100 delay-0"
            )}
          >
            {/* 顶部齿孔条 */}
            <div className="flex justify-end items-center px-4 pb-2 overflow-hidden gap-3 border-b border-neutral-800/80 shrink-0" aria-hidden="true">
              {Array.from({ length: 48 }).map((_, i) => (
                <div
                  key={`photo-top-sprocket-${i}`}
                  className="h-2 w-1.5 shrink-0 rounded-xs bg-neutral-700/80 border border-neutral-600/30"
                />
              ))}
            </div>

            {/* 随机6张代表作无限循环滚动轨道（复用 beUI Marquee，repeat=3 保证 1400px 胶片带无缝铺满） */}
            <Marquee
              speed={32}
              gap="0.875rem"
              fade={false}
              repeat={3}
              pauseOnHover
              paused={isGalleryOpen || activeVideo !== null}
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
                    src={getThumbSrc(card.coverSrc)}
                    alt={card.projectTitle}
                    fill
                    sizes="(max-width: 640px) 152px, 176px"
                    className="object-cover transition-transform duration-500 group-hover/frame:scale-105"
                    decoding="async"
                    onError={(e) => {
                      const t = e.currentTarget as HTMLImageElement;
                      if (t.src !== card.coverSrc) t.src = card.coverSrc;
                    }}
                  />

                  {/* 胶卷项目标签覆盖层 */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent opacity-0 group-hover/frame:opacity-100 group-focus-visible/frame:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity duration-200 flex flex-col justify-end p-2.5">
                    <span className="text-xs font-sans font-medium text-white line-clamp-1 drop-shadow-sm">
                      {card.projectTitle}
                    </span>
                  </div>
                </button>
              ))}
            </Marquee>

            {/* 底部齿孔条 */}
            <div className="flex justify-end items-center px-4 pt-2 overflow-hidden gap-3 border-t border-neutral-800/80 shrink-0" aria-hidden="true">
              {Array.from({ length: 48 }).map((_, i) => (
                <div
                  key={`photo-bottom-sprocket-${i}`}
                  className="h-2 w-1.5 shrink-0 rounded-xs bg-neutral-700/80 border border-neutral-600/30"
                />
              ))}
            </div>
          </div>

          {/* 收起状态的刚性立体暗盒按钮：键盘可达且严格锁死尺寸在最右侧 */}
          <button
            type="button"
            onClick={() => handleSwitchStrip("photo")}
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
            {/* 胶卷引带舌片（左侧微凸） */}
            <div className="absolute top-1/2 -translate-y-1/2 -left-1 w-1.5 h-9 bg-neutral-950/80 rounded-l-xs pointer-events-none" aria-hidden="true" />

            {/* 顶部金属转钮 */}
            <div className="w-8 h-2 rounded-full bg-neutral-700 border border-neutral-600 shadow-inner shrink-0 flex items-center justify-center" aria-hidden="true">
              <div className="w-2 h-1 rounded-full bg-neutral-900" />
            </div>

            {/* 纯净竖排大字：照片 */}
            <span className="my-auto text-sm sm:text-[0.9375rem] font-sans font-bold tracking-[0.3em] text-neutral-300 group-hover:text-white transition-colors [writing-mode:vertical-rl] select-none">
              照片
            </span>

            {/* 底部金属转钮 */}
            <div className="w-8 h-2 rounded-full bg-neutral-700 border border-neutral-600 shadow-inner shrink-0 flex items-center justify-center" aria-hidden="true">
              <div className="w-2 h-1 rounded-full bg-neutral-900" />
            </div>
          </button>
        </div>
      </div>

      {/* ==================== 3. 原生模态 <dialog> Level 2：总照片墙网格 & beUI ImageViewer 顶层灯箱（兄弟 <dialog> 互不干扰） ==================== */}
      <ImageViewer
        images={viewerImages}
        value={activePhotoId}
        onValueChange={handleViewerValueChange}
        label="照片"
      >
        <dialog
          ref={galleryDialogRef}
          {...({ closedby: "any" } as Record<string, string>)}
          aria-labelledby={galleryTitleId}
          onClose={handleDialogClose}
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
                    {displayPhotos.length} 张照片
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

              {/* Level 2: 固定分类胶囊栏 + 独立滚动照片墙网格（消除高度展开动画和内容滞后引起的多帧重排） */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-5xl flex-1 min-h-0 flex flex-col overflow-hidden"
              >
                {/* 一级分类胶囊 Tablist */}
                <div
                  role="tablist"
                  aria-label="摄影作品分类"
                  className="inline-flex items-center p-0.5 min-[370px]:p-1 rounded-full bg-neutral-100 dark:bg-neutral-800/90 border border-neutral-200/80 dark:border-neutral-700/80 shrink-0 self-start mb-2 overflow-x-auto no-scrollbar max-w-full"
                >
                  {MAIN_CATEGORIES.map((cat, idx) => {
                    const isActive = mainCategory === cat.id;
                    const count =
                      cat.id === "all"
                        ? photoCounts.all
                        : cat.id === "tws"
                          ? photoCounts.tws
                          : photoCounts.personal;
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
                  {/* TodayWellSpent 二级项目胶囊（置于滚动视口内部顶部，切换分类时不挤压滚动容器高度） */}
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
                          全部 TWS 项目 ({photoCounts.tws})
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

                  {/* 照片网格展示（按分类独立挂载网格 + 集成 beUI ImageViewer 共享元素形变） */}
                  <ImageViewerGallery
                    key={`${mainCategory}-${twsSubCategory}`}
                    role="tabpanel"
                    aria-labelledby={`gallery-tab-${mainCategory}`}
                    className="grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-1"
                  >
                    {visibleViewerImages.map((img, idx) => (
                      <ImageViewerThumbnail
                        key={`grid-photo-${img.id}`}
                        imageId={img.id}
                        loading={idx < 8 ? "eager" : "lazy"}
                        className="aspect-[4/3] border border-neutral-200 dark:border-neutral-800 group transition-transform duration-300 hover:scale-[1.01] hover:border-neutral-400 cursor-pointer text-left shadow-2xs"
                        imageClassName="transition-transform duration-300 group-hover:scale-105"
                      >
                        <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/70 via-black/30 to-transparent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity pointer-events-none">
                          <span className="text-[0.6875rem] font-sans font-medium text-white truncate block drop-shadow-sm">
                            {img.caption}
                          </span>
                        </div>
                      </ImageViewerThumbnail>
                    ))}
                  </ImageViewerGallery>

                  {/* 触底加载哨兵 */}
                  <div ref={sentinelRef} className="h-10 w-full shrink-0" />
                </div>
              </div>

              {/* 移动端常驻右下角退出按钮（Level 2） */}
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
                          <path d="M6 6 C 16 6, 28 14, 30 31" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                          <path d="M23 26 C 27 29, 29 30, 30 31" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                          <path d="M32 23 C 32 26, 31 29, 30 31" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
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
        </dialog>

        <ImageViewerContent
          header={
            <>
              <ImageViewerCounter />
              <ImageViewerClose />
            </>
          }
        >
          <ImageViewerPrevious />
          <ImageViewerCaption />
          <ImageViewerNext />
        </ImageViewerContent>
      </ImageViewer>

      {/* ==================== 4. 原生模态 <dialog>：视频项目播放弹窗 ==================== */}
      <dialog
        ref={videoDialogRef}
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby={videoTitleId}
        onClose={() => setActiveVideo(null)}
        onPointerDown={(e) => {
          if (!("closedBy" in HTMLDialogElement.prototype)) {
            videoPressedOutsideRef.current = isOutsideDialog(e, e.currentTarget);
          }
        }}
        onPointerUp={(e) => {
          if (
            !("closedBy" in HTMLDialogElement.prototype) &&
            videoPressedOutsideRef.current &&
            isOutsideDialog(e, e.currentTarget)
          ) {
            setActiveVideo(null);
          }
          videoPressedOutsideRef.current = false;
        }}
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
            {/* 顶部标题栏 */}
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

            {/* 16:9 官方嵌入播放区 */}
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

            {/* 下方：其他视频切换列表（全出血贴边，避免暗色下内边距截断形成黑脏边缘） */}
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
                        src={getThumbSrc(item.imageSrc)}
                        alt={item.title}
                        fill
                        sizes="176px"
                        loading="lazy"
                        className="object-cover transition-transform duration-300 group-hover/playlist:scale-105"
                        decoding="async"
                        onError={(e) => {
                          const t = e.currentTarget as HTMLImageElement;
                          if (t.src !== item.imageSrc) t.src = item.imageSrc;
                        }}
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
      </dialog>
    </>
  );
}
