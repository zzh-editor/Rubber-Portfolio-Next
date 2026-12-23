"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import {
  onAudioContextUnlocked,
  retainAudioContext,
  unlockAudioContext,
} from "@/lib/audio-context";

export interface UseSoundOptions {
  enabled?: boolean;
  volume?: number;
  playbackRateJitter?: number;
}

const MASTER_GAIN = 0.85;
const rawBufferCache = new Map<string, Promise<ArrayBuffer | null>>();
const decodingCache = new WeakMap<BaseAudioContext, Map<string, Promise<AudioBuffer | null>>>();
const decodedBufferCache = new WeakMap<BaseAudioContext, Map<string, AudioBuffer>>();

function fetchRawAudio(src: string): Promise<ArrayBuffer | null> {
  const existing = rawBufferCache.get(src);
  if (existing) return existing;

  const promise = fetch(src)
    .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error(`HTTP ${res.status}`))))
    .catch(() => {
      rawBufferCache.delete(src);
      return null;
    });
  rawBufferCache.set(src, promise);
  return promise;
}

function getDecodedBuffer(ctx: BaseAudioContext, src: string): AudioBuffer | null {
  return decodedBufferCache.get(ctx)?.get(src) ?? null;
}

function loadBuffer(ctx: BaseAudioContext, src: string): Promise<AudioBuffer | null> {
  const cached = getDecodedBuffer(ctx, src);
  if (cached) return Promise.resolve(cached);

  let map = decodingCache.get(ctx);
  if (!map) {
    map = new Map();
    decodingCache.set(ctx, map);
  }
  const existing = map.get(src);
  if (existing) return existing;

  const promise = fetchRawAudio(src)
    .then((arr) => {
      if (!arr) return null;
      // slice(0) 防止 decodeAudioData detach 共享的原始 ArrayBuffer
      return ctx.decodeAudioData(arr.slice(0));
    })
    .then((buffer) => {
      if (!buffer) return null;
      let readyMap = decodedBufferCache.get(ctx);
      if (!readyMap) {
        readyMap = new Map();
        decodedBufferCache.set(ctx, readyMap);
      }
      readyMap.set(src, buffer);
      return buffer;
    })
    .catch(() => {
      map?.delete(src);
      return null;
    });

  map.set(src, promise);
  return promise;
}

function playDecoded(
  ctx: AudioContext,
  buffer: AudioBuffer,
  gainLevel: number,
  playbackRateJitter: number
) {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  if (playbackRateJitter > 0) {
    source.playbackRate.value = 1 + (Math.random() * 2 - 1) * playbackRateJitter;
  }
  const gain = ctx.createGain();
  gain.gain.value = gainLevel;
  source.connect(gain).connect(ctx.destination);
  source.start(0);
}

function playHtmlAudioFallback(src: string, gainLevel: number) {
  if (typeof Audio === "undefined") return;
  try {
    const audio = new Audio(src);
    audio.volume = Math.max(0, Math.min(1, gainLevel));
    void audio.play().catch(() => undefined);
  } catch {
    // 忽略兜底播放失败
  }
}

/** 轻量静态采样播放器：提前拉取并预解码 MP3，点击时优先 0ms 同步播放以兼容 iOS Safari */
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
    const release = retainAudioContext();
    void fetchRawAudio(src);
    const offUnlock = onAudioContextUnlocked((ctx) => {
      void loadBuffer(ctx, src);
    });
    return () => {
      offUnlock();
      release();
    };
  }, [src, enabled, volume]);

  return useCallback((overrideVolume?: number) => {
    const cur = latestRef.current;
    const gainLevel = (overrideVolume ?? cur.volume) * MASTER_GAIN;
    if (!cur.enabled || gainLevel <= 0) return;

    const ctx = unlockAudioContext();
    if (!ctx) {
      playHtmlAudioFallback(cur.src, gainLevel);
      return;
    }

    // 快路径：已解锁且已解码时同步触发，彻底避开移动端异步用户手势过期
    const readyBuffer = getDecodedBuffer(ctx, cur.src);
    if (readyBuffer && ctx.state === "running") {
      playDecoded(ctx, readyBuffer, gainLevel, cur.playbackRateJitter);
      return;
    }

    const startPlay = async () => {
      const t0 = performance.now();
      if (ctx.state !== "running") {
        await ctx.resume().catch(() => undefined);
      }
      if (performance.now() - t0 > 1500) return;

      const buffer = await loadBuffer(ctx, cur.src);
      if (performance.now() - t0 > 1500) return;

      if (buffer && ctx.state === "running") {
        playDecoded(ctx, buffer, gainLevel, cur.playbackRateJitter);
        return;
      }

      playHtmlAudioFallback(cur.src, gainLevel);
    };

    void startPlay();
  }, []);
}
