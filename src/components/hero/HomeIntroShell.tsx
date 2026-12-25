"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { EASE_OUT } from "@/lib/ease";

type IntroPhase = "waving" | "flying" | "done";

interface FlyTarget {
  dx: number;
  dy: number;
  scale: number;
}

const MIN_WAVE_MS = 950;
const MAX_WAIT_MS = 1400;
const FLY_MS = 450;

export function HomeIntroShell({ children }: { children: React.ReactNode }) {
  const shouldReduceMotion = useReducedMotion();
  const [phase, setPhase] = useState<IntroPhase>("waving");
  const [flyTarget, setFlyTarget] = useState<FlyTarget>({ dx: 0, dy: 0, scale: 1 });
  const splashWaveRef = useRef<HTMLSpanElement>(null);

  const effectivePhase: IntroPhase = shouldReduceMotion ? "done" : phase;

  // 控制底层 Hero 👋 占位显隐，确保飞入同帧无缝交接零重影
  useEffect(() => {
    const anchor = document.querySelector<HTMLElement>("[data-hero-wave-anchor]");
    if (!anchor) return;
    anchor.style.opacity = effectivePhase === "done" ? "1" : "0";
  }, [effectivePhase]);

  useEffect(() => {
    if (shouldReduceMotion || phase !== "waving") return;

    let finished = false;
    let minElapsed = false;
    let videoReady = false;

    const launchFly = () => {
      if (finished) return;
      finished = true;

      const anchor = document.querySelector<HTMLElement>("[data-hero-wave-anchor]");
      const waveEl = splashWaveRef.current;
      if (anchor && waveEl) {
        const aRect = anchor.getBoundingClientRect();
        const wRect = waveEl.getBoundingClientRect();
        if (aRect.width > 0 && wRect.width > 0) {
          const dx = aRect.left + aRect.width / 2 - (wRect.left + wRect.width / 2);
          const dy = aRect.top + aRect.height / 2 - (wRect.top + wRect.height / 2);
          const scale = aRect.height / wRect.height;
          setFlyTarget({ dx, dy, scale });
        }
      }
      setPhase("flying");
    };

    const onVideoReady = () => {
      videoReady = true;
      if (minElapsed) launchFly();
    };

    window.addEventListener("hero-video-ready", onVideoReady, { once: true });

    const minTimer = window.setTimeout(() => {
      minElapsed = true;
      if (videoReady) launchFly();
    }, MIN_WAVE_MS);

    const maxTimer = window.setTimeout(() => {
      launchFly();
    }, MAX_WAIT_MS);

    return () => {
      window.removeEventListener("hero-video-ready", onVideoReady);
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
    };
  }, [phase, shouldReduceMotion]);

  useEffect(() => {
    if (effectivePhase !== "flying") return;
    const doneTimer = window.setTimeout(() => {
      setPhase("done");
    }, FLY_MS);
    return () => window.clearTimeout(doneTimer);
  }, [effectivePhase]);

  const showContent = effectivePhase !== "waving";

  return (
    <>
      <div
        className="relative w-full min-h-screen bg-white dark:bg-[#0C0C0C]"
        style={
          shouldReduceMotion || effectivePhase === "done"
            ? undefined
            : {
                opacity: showContent ? 1 : 0,
                transition: "opacity 380ms cubic-bezier(0.22, 1, 0.36, 1)",
              }
        }
      >
        {children}
      </div>

      {effectivePhase !== "done" && (
        <div
          data-hero-splash=""
          aria-hidden="true"
          className="fixed inset-0 z-[100] pointer-events-none select-none flex items-center justify-center"
        >
          {/* 全屏不透明开屏背景，飞入阶段淡出显露页面内容 */}
          <motion.div
            initial={false}
            animate={{ opacity: effectivePhase === "waving" ? 1 : 0 }}
            transition={{ duration: 0.36, ease: EASE_OUT }}
            className="absolute inset-0 bg-white dark:bg-[#0C0C0C]"
          />

          {/* 居中大号 👋 摇手两下后，沿纯 GPU 弹簧曲线无缝飞入 Hero 标题 */}
          <motion.div
            initial={false}
            animate={
              effectivePhase === "flying"
                ? {
                    x: flyTarget.dx,
                    y: flyTarget.dy,
                    scale: flyTarget.scale,
                  }
                : { x: 0, y: 0, scale: 1 }
            }
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 28,
              mass: 0.8,
            }}
            className="relative z-10 will-change-transform"
          >
            <motion.span
              ref={splashWaveRef}
              initial={{ scale: 0.72, opacity: 0, rotate: -10 }}
              animate={
                effectivePhase === "waving"
                  ? {
                      scale: 1,
                      opacity: 1,
                      rotate: [0, 22, -12, 20, -8, 10, 0],
                    }
                  : { scale: 1, opacity: 1, rotate: 0 }
              }
              transition={
                effectivePhase === "waving"
                  ? {
                      scale: { type: "spring", stiffness: 320, damping: 24 },
                      opacity: { duration: 0.2, ease: EASE_OUT },
                      rotate: { duration: 0.9, ease: "easeInOut", times: [0, 0.16, 0.34, 0.54, 0.72, 0.88, 1] },
                    }
                  : { duration: 0.18, ease: EASE_OUT }
              }
              className="inline-block text-6xl sm:text-7xl leading-none origin-[70%_70%]"
            >
              👋
            </motion.span>
          </motion.div>
        </div>
      )}
    </>
  );
}
