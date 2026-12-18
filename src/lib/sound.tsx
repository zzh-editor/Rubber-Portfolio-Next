"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { getAudioContext, retainAudioContext } from "@/lib/audio-context";

export interface UseSoundOptions {
  enabled?: boolean;
  volume?: number;
  playbackRateJitter?: number;
}

const MASTER_GAIN = 0.85;
const bufferCache = new WeakMap<BaseAudioContext, Map<string, Promise<AudioBuffer | null>>>();

function loadBuffer(ctx: BaseAudioContext, src: string): Promise<AudioBuffer | null> {
  let map = bufferCache.get(ctx);
  if (!map) {
    map = new Map();
    bufferCache.set(ctx, map);
  }
  const existing = map.get(src);
  if (existing) return existing;

  const promise = fetch(src)
    .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error(`HTTP ${res.status}`))))
    .then((arr) => ctx.decodeAudioData(arr))
    .catch(() => null);
  map.set(src, promise);
  return promise;
}

/** 轻量静态采样播放器：首次交互按需加载 MP3 并在内存中缓存解码后的 AudioBuffer */
export function useSound(
  src: string,
  { enabled = true, volume = 1, playbackRateJitter = 0.03 }: UseSoundOptions = {}
) {
  const latestRef = useRef({ src, enabled, volume, playbackRateJitter });
  useLayoutEffect(() => {
    latestRef.current = { src, enabled, volume, playbackRateJitter };
  });

  useEffect(() => {
    if (!enabled || volume <= 0) return;
    return retainAudioContext();
  }, [enabled, volume]);

  return useCallback((overrideVolume?: number) => {
    const cur = latestRef.current;
    const gainLevel = (overrideVolume ?? cur.volume) * MASTER_GAIN;
    if (!cur.enabled || gainLevel <= 0) return;

    const ctx = getAudioContext();
    if (!ctx) return;

    const startPlay = async () => {
      const t0 = performance.now();
      if (ctx.state !== "running") {
        await ctx.resume().catch(() => undefined);
      }
      if (ctx.state !== "running" || performance.now() - t0 > 350) return;

      const buffer = await loadBuffer(ctx, cur.src);
      if (!buffer || ctx.state !== "running") return;

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      if (cur.playbackRateJitter > 0) {
        source.playbackRate.value = 1 + (Math.random() * 2 - 1) * cur.playbackRateJitter;
      }
      const gain = ctx.createGain();
      gain.gain.value = gainLevel;
      source.connect(gain).connect(ctx.destination);
      source.start();
    };

    void startPlay();
  }, []);
}
