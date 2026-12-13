// 共享 Web Audio 上下文管理器，避免重复创建 AudioContext 并支持首次交互解锁

type AudioContextCtor = typeof AudioContext;

let context: AudioContext | null = null;
let master: GainNode | null = null;
let users = 0;
let unlockListening = false;

export interface SoundSettingsEntry {
  depth: number;
  enabled: boolean;
  volume: number;
}

const providers = new Set<SoundSettingsEntry>();
let allowed = true;
let volume = 1;

function applySettings() {
  let chosen: SoundSettingsEntry | undefined;
  for (const entry of providers) {
    if (!chosen || entry.depth >= chosen.depth) chosen = entry;
  }
  allowed = chosen?.enabled ?? true;
  volume = Math.min(1, Math.max(0, chosen?.volume ?? 1));
  if (master) master.gain.value = volume;
}

function handleFirstGesture() {
  if (users <= 0) return;
  const ctx = getAudioContext();
  if (ctx && ctx.state === "running") {
    detachUnlockListeners();
  }
}

function attachUnlockListeners() {
  if (unlockListening || typeof window === "undefined") return;
  unlockListening = true;
  window.addEventListener("pointerdown", handleFirstGesture, { capture: true, passive: true });
  window.addEventListener("keydown", handleFirstGesture, { capture: true, passive: true });
  window.addEventListener("touchstart", handleFirstGesture, { capture: true, passive: true });
}

function detachUnlockListeners() {
  if (!unlockListening || typeof window === "undefined") return;
  unlockListening = false;
  window.removeEventListener("pointerdown", handleFirstGesture, { capture: true });
  window.removeEventListener("keydown", handleFirstGesture, { capture: true });
  window.removeEventListener("touchstart", handleFirstGesture, { capture: true });
}

export function registerSoundSettings(entry: SoundSettingsEntry) {
  providers.add(entry);
  applySettings();
  return {
    update: applySettings,
    release() {
      providers.delete(entry);
      applySettings();
    },
  };
}

export function retainAudioContext() {
  users++;
  attachUnlockListeners();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    users--;
    if (users === 0) {
      detachUnlockListeners();
      if (context) {
        void context.close();
        context = null;
        master = null;
      }
    }
  };
}

export function getAudioContext(): AudioContext | null {
  if (!allowed || volume <= 0) return null;
  if (!context) {
    if (typeof window === "undefined") return null;
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  if (context.state === "suspended") void context.resume().catch(() => undefined);
  return context;
}

export function audioOutput(ctx: AudioContext): AudioNode {
  if (master?.context !== ctx) {
    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);
  }
  return master;
}
