"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { play, setTheme, setVolume, unlock, type BuiltinCue } from "@anaarsonist/ruido";
import { useBind } from "@anaarsonist/ruido/react";
import { paper } from "@/lib/paper";
import { SOUND_CUES, type CustomSoundCueName } from "@/lib/ruido-cues";

export type AppSoundCue = BuiltinCue | CustomSoundCueName;

export interface UseSoundOptions {
  enabled?: boolean;
  volume?: number;
}

type NavigatorWithAudioSession = Navigator & {
  audioSession?: { type: string };
};

const MASTER_GAIN = 0.85;
let globalUnlockAttached = false;
let themeInitialized = false;

function ensureAudioSessionPlayback() {
  if (typeof navigator === "undefined") return;
  try {
    const nav = navigator as NavigatorWithAudioSession;
    if (nav.audioSession && nav.audioSession.type !== "playback") {
      nav.audioSession.type = "playback";
    }
  } catch {
    // 部分浏览器不支持 audioSession
  }
}

export function initPaperTheme() {
  if (themeInitialized) return;
  themeInitialized = true;
  setTheme(paper);
  setVolume(MASTER_GAIN);
}

export function unlockRuidoAudio() {
  if (typeof window === "undefined") return;
  initPaperTheme();
  ensureAudioSessionPlayback();
  void unlock().catch(() => undefined);
}

function attachGlobalUnlockListeners() {
  if (globalUnlockAttached || typeof window === "undefined") return;
  globalUnlockAttached = true;

  const onGesture = () => {
    unlockRuidoAudio();
  };

  window.addEventListener("touchend", onGesture, { capture: true, passive: true });
  window.addEventListener("click", onGesture, { capture: true, passive: true });
  window.addEventListener("pointerdown", onGesture, { capture: true, passive: true });
  window.addEventListener("keydown", onGesture, { capture: true, passive: true });
}

/** 根级初始化：在应用启动时设置 paper 主题并调用一次 useBind() 接管 [data-ruido] 控件 */
export function RuidoProvider() {
  initPaperTheme();
  useBind();

  useEffect(() => {
    attachGlobalUnlockListeners();
  }, []);

  return null;
}

function isCustomCue(name: AppSoundCue): name is CustomSoundCueName {
  return Object.prototype.hasOwnProperty.call(SOUND_CUES, name);
}

/** 基于 @anaarsonist/ruido 的音效触发 Hook（支持 paper 主题内置 cue 与自定义日夜 cue） */
export function useRuidoSound(
  cueName: AppSoundCue,
  { enabled = true, volume = 1 }: UseSoundOptions = {}
) {
  const latestRef = useRef({ cueName, enabled, volume });
  useLayoutEffect(() => {
    latestRef.current = { cueName, enabled, volume };
  });

  useEffect(() => {
    if (!enabled || volume <= 0) return;
    attachGlobalUnlockListeners();
  }, [enabled, volume]);

  return useCallback((overrideVolume?: number) => {
    const cur = latestRef.current;
    const finalVolume = Math.max(0, Math.min(1, overrideVolume ?? cur.volume));
    if (!cur.enabled || finalVolume <= 0) return;

    unlockRuidoAudio();
    if (isCustomCue(cur.cueName)) {
      play(SOUND_CUES[cur.cueName], { volume: finalVolume });
    } else {
      play(cur.cueName, { volume: finalVolume });
    }
  }, []);
}
