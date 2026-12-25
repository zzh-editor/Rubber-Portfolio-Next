"use client";

import * as React from "react";
import { flushSync } from "react-dom";
import {
  getDeviceTimeTheme,
  getMsUntilNextThemeBoundary,
  syncDocumentThemeColor,
  THEME_COLORS,
  type ThemeMode,
} from "@/lib/theme";

interface ThemeContextValue {
  theme: ThemeMode;
  resolvedTheme: ThemeMode;
  setTheme: (next: ThemeMode) => void;
}

const ThemeContext = React.createContext<ThemeContextValue | undefined>(undefined);

function withoutTransitions(fn: () => void) {
  const style = document.createElement("style");
  style.appendChild(
    document.createTextNode(
      "*,*::before,*::after{-webkit-transition:none!important;transition:none!important}"
    )
  );
  document.head.appendChild(style);
  fn();
  void window.getComputedStyle(document.body).opacity;
  window.setTimeout(() => {
    style.remove();
  }, 1);
}

function applyThemeToDom(mode: ThemeMode) {
  const root = document.documentElement;
  const bg = THEME_COLORS[mode];
  root.classList.remove("light", "dark");
  root.classList.add(mode);
  root.style.colorScheme = mode === "light" ? "only light" : "dark";
  root.style.backgroundColor = bg;
  if (document.body) {
    document.body.style.backgroundColor = bg;
  }
  syncDocumentThemeColor(mode);
}

function getInitialTheme(): ThemeMode {
  if (typeof document === "undefined") {
    return "light";
  }
  const { classList } = document.documentElement;
  if (classList.contains("dark")) return "dark";
  if (classList.contains("light")) return "light";
  return getDeviceTimeTheme();
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = React.useState<ThemeMode>(getInitialTheme);
  const lastAutoThemeRef = React.useRef<ThemeMode | null>(null);

  const setTheme = React.useCallback((next: ThemeMode) => {
    withoutTransitions(() => {
      applyThemeToDom(next);
      flushSync(() => {
        setThemeState(next);
      });
    });
  }, []);

  React.useEffect(() => {
    applyThemeToDom(getInitialTheme());
    lastAutoThemeRef.current = getDeviceTimeTheme();

    let timerId: number | undefined;

    const scheduleNextBoundary = () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
      const waitMs = getMsUntilNextThemeBoundary();
      timerId = window.setTimeout(() => {
        syncAtScheduleBoundary();
        scheduleNextBoundary();
      }, waitMs);
    };

    const syncAtScheduleBoundary = () => {
      const autoNow = getDeviceTimeTheme();
      if (lastAutoThemeRef.current !== null && autoNow !== lastAutoThemeRef.current) {
        lastAutoThemeRef.current = autoNow;
        applyThemeToDom(autoNow);
        setThemeState(autoNow);
      }
    };

    const onWake = () => {
      if (document.visibilityState === "hidden") return;
      syncAtScheduleBoundary();
      scheduleNextBoundary();
    };

    scheduleNextBoundary();
    window.addEventListener("focus", onWake);
    document.addEventListener("visibilitychange", onWake);

    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
      window.removeEventListener("focus", onWake);
      document.removeEventListener("visibilitychange", onWake);
    };
  }, []);

  const value = React.useMemo<ThemeContextValue>(
    () => ({
      theme,
      resolvedTheme: theme,
      setTheme,
    }),
    [theme, setTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = React.useContext(ThemeContext);
  if (!ctx) {
    return {
      theme: "light",
      resolvedTheme: "light",
      setTheme: () => {},
    };
  }
  return ctx;
}
