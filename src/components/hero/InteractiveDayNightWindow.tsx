"use client";

import React, { useRef, useEffect } from "react";
import { personalProfile } from "@/data/portfolio-data";

export function InteractiveDayNightWindow() {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    const container = containerRef.current;
    if (!video || !container) return;

    let isIntersecting = false;
    let isGalleryOpen = false;
    let canStreamVideo = false;
    let loadTimer: number | undefined;
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const conn = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;

    const updatePlayback = () => {
      if (
        canStreamVideo &&
        isIntersecting &&
        !isGalleryOpen &&
        !document.hidden &&
        !motionQuery.matches
      ) {
        if (video.preload === "none") {
          video.preload = "auto";
        }
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    };

    const enableStreamWhenReady = () => {
      if (conn?.saveData) return;
      const slow = conn?.effectiveType === "slow-2g" || conn?.effectiveType === "2g" || conn?.effectiveType === "3g";
      const activate = () => {
        canStreamVideo = true;
        updatePlayback();
      };
      if (slow) {
        loadTimer = window.setTimeout(activate, 500);
      } else {
        activate();
      }
    };

    const onWindowLoad = () => {
      enableStreamWhenReady();
    };

    if (document.readyState === "complete") {
      enableStreamWhenReady();
    } else {
      window.addEventListener("load", onWindowLoad, { once: true });
    }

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

    window.addEventListener("gallery-visibility-change", handleGalleryChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    motionQuery.addEventListener("change", updatePlayback);

    return () => {
      if (loadTimer !== undefined) window.clearTimeout(loadTimer);
      window.removeEventListener("load", onWindowLoad);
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
        视频播放容器四周自带 Alpha 渐变遮罩：
        不依赖额外阴影/伪类图层效果，直接在容器自身衰减 Alpha 到底，
        视频内容进入外侧区域自然虚化，与背景底色无缝晕染融合，无任何生硬切边。
      */}
      <div className="relative w-full aspect-[16/9.5] sm:aspect-[16/9.2] video-container-alpha-mask">
        <video
          ref={videoRef}
          width={1920}
          height={1080}
          poster="/images/hero-poster.webp"
          aria-hidden="true"
          playsInline
          loop
          muted
          preload="none"
          className="w-full h-full object-cover pointer-events-none"
        >
          <source src={personalProfile.assets.heroVideoWebm} type="video/webm" />
          <source src={personalProfile.assets.heroVideoMp4} type="video/mp4" />
        </video>
      </div>
    </div>
  );
}
