"use client";

import React, { useSyncExternalStore } from "react";
import { Sun, Moon } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useTheme } from "@/components/ThemeProvider";
import { cn } from "@/lib/utils";
import { useSound } from "@/lib/sound";
import {
  THEME_TRANSITION_MS,
  nightToDaySound,
  dayToNightSound,
} from "@/lib/sounds/theme";

const emptySubscribe = () => () => {};

function useMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  const playNightToDay = useSound(nightToDaySound);
  const playDayToNight = useSound(dayToNightSound);

  if (!mounted) {
    return (
      <aside
        aria-label="Theme Switcher"
        aria-hidden="true"
        className={cn(
          "fixed top-[max(1.25rem,env(safe-area-inset-top))] right-[max(1.25rem,env(safe-area-inset-right))] sm:top-8 sm:right-8 z-[60]",
          className
        )}
      >
        <div className="flex items-center justify-center size-9 sm:size-10 rounded-full border shadow-xs bg-white/90 text-neutral-700 border-black/10 dark-surface-2 dark:text-amber-400 dark:border-white/15">
          <Sun className="hidden dark:block size-4 text-amber-400" aria-hidden="true" />
          <Moon className="block dark:hidden size-4 text-neutral-700" aria-hidden="true" />
        </div>
      </aside>
    );
  }

  const isDark = resolvedTheme === "dark";

  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const nextTheme = isDark ? "light" : "dark";
    if (nextTheme === "light") {
      playNightToDay();
    } else {
      playDayToNight();
    }
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!document.startViewTransition || prefersReducedMotion) {
      setTheme(nextTheme);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const root = document.documentElement;
    root.dataset.beuiVt = "circle-blur";

    const transition = document.startViewTransition(() => {
      setTheme(nextTheme);
    });

    transition.ready
      .then(() => {
        root.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: THEME_TRANSITION_MS,
            easing: "cubic-bezier(0.4, 0, 0.2, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      })
      .catch(() => undefined);

    transition.finished.finally(() => {
      delete root.dataset.beuiVt;
    });
  };

  return (
    <aside
      aria-label="Theme Switcher"
      className={cn(
        "fixed top-[max(1.25rem,env(safe-area-inset-top))] right-[max(1.25rem,env(safe-area-inset-right))] sm:top-8 sm:right-8 z-[60]",
        className
      )}
    >
      <button
        type="button"
        onClick={handleToggle}
        aria-label={isDark ? "切换为亮色模式" : "切换为暗色模式"}
        title={isDark ? "切换为亮色模式" : "切换为暗色模式"}
        className={cn(
          "relative flex items-center justify-center size-9 sm:size-10 rounded-full",
          "after:content-[''] after:absolute after:-inset-1.5 sm:after:hidden",
          "border transition-all duration-300 cursor-pointer shadow-xs",
          "hover:scale-105 active:scale-95",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400",
          isDark
            ? "dark-surface-2 text-neutral-200 border-white/15 hover:border-white/30"
            : "bg-white/90 text-neutral-800 border-black/10 hover:border-black/20 hover:bg-white"
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          {isDark ? (
            <motion.span
              key="sun"
              initial={{ rotate: -90, scale: 0.6, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: 90, scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center justify-center"
            >
              <Sun className="size-4 text-amber-400" />
            </motion.span>
          ) : (
            <motion.span
              key="moon"
              initial={{ rotate: 90, scale: 0.6, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: -90, scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center justify-center"
            >
              <Moon className="size-4 text-neutral-700" />
            </motion.span>
          )}
        </AnimatePresence>
      </button>
    </aside>
  );
}
