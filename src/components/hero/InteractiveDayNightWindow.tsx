"use client";

import React, { useRef, useEffect } from "react";
import { SITE_PROFILE } from "@/data/site-content";

export function InteractiveDayNightWindow() {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const readyDispatchedRef = useRef(false);

  useEffect(() => {
    const video = videoRef.current;
    const container = containerRef.current;
    if (!video || !container) return;

    let isIntersecting = false;
    let isGalleryOpen = false;
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const conn = (
      navigator as Navigator & {
        connection?: { saveData?: boolean };
      }
    ).connection;

    if (conn?.saveData) {
      video.preload = "metadata";
    } else {
      video.preload = "auto";
    }

    const markReady = () => {
      if (readyDispatchedRef.current) return;
      readyDispatchedRef.current = true;
      window.dispatchEvent(new CustomEvent("hero-video-ready"));
    };

    if (video.readyState >= 2) {
      markReady();
    }

    const updatePlayback = () => {
      if (
        !conn?.saveData &&
        isIntersecting &&
        !isGalleryOpen &&
        !document.hidden &&
        !motionQuery.matches
      ) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isIntersecting = entry.isIntersecting;
        updatePlayback();
      },
      { threshold: 0.05 }
    );
    observer.observe(container);

    const handleGalleryChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ isOpen?: boolean }>;
      isGalleryOpen = !!customEvent.detail?.isOpen;
      updatePlayback();
    };

    const handleVisibilityChange = () => {
      updatePlayback();
    };

    video.addEventListener("loadeddata", markReady);
    video.addEventListener("canplay", markReady);
    window.addEventListener("gallery-visibility-change", handleGalleryChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    motionQuery.addEventListener("change", updatePlayback);

    return () => {
      video.removeEventListener("loadeddata", markReady);
      video.removeEventListener("canplay", markReady);
      observer.disconnect();
      window.removeEventListener("gallery-visibility-change", handleGalleryChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      motionQuery.removeEventListener("change", updatePlayback);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full my-6 sm:my-8 select-none pointer-events-none flex items-center justify-center"
    >
      {/* 
        视频播放容器四周自带预烘焙 PNG Alpha 渐变遮罩：
        零运行时高斯模糊计算开销，同时与背景底色无缝晕染融合。
      */}
      <div className="relative w-full aspect-[16/9.5] sm:aspect-[16/9.2] video-container-alpha-mask">
        <video
          ref={videoRef}
          width={960}
          height={540}
          poster={SITE_PROFILE.heroPoster}
          aria-hidden="true"
          playsInline
          loop
          muted
          preload="auto"
          className="w-full h-full object-cover pointer-events-none"
        >
          <source src={SITE_PROFILE.heroVideoMp4} type="video/mp4" />
          <source src={SITE_PROFILE.heroVideoWebm} type="video/webm" />
        </video>
      </div>
    </div>
  );
}
