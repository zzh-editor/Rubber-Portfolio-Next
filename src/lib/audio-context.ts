// 共享 Web Audio 上下文管理：按需创建、iOS Safari 静音键与手势解锁及预解码回调通知

type AudioContextCtor = typeof AudioContext;
type UnlockListener = (ctx: AudioContext) => void;
type NavigatorWithAudioSession = Navigator & {
  audioSession?: { type: string };
};

let context: AudioContext | null = null;
let users = 0;
let unlockListening = false;
let silentBufferPlayed = false;
const unlockListeners = new Set<UnlockListener>();

function configurePlaybackAudioSession() {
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

function notifyUnlocked(ctx: AudioContext) {
  if (ctx.state !== "running") return;
  for (const cb of unlockListeners) {
    cb(ctx);
  }
}

function playSilentUnlockBuffer(ctx: AudioContext) {
  if (silentBufferPlayed) return;
  try {
    const buf = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0);
    silentBufferPlayed = true;
  } catch {
    // 忽略异常
  }
}

function handleGestureUnlock() {
  if (users <= 0) return;
  const ctx = unlockAudioContext();
  if (ctx && ctx.state === "running") {
    detachUnlockListeners();
  }
}

function attachUnlockListeners() {
  if (unlockListening || typeof window === "undefined") return;
  unlockListening = true;
  // iOS Safari 仅在 touchend / click 等手势中稳定解除 AudioContext 挂起
  window.addEventListener("touchend", handleGestureUnlock, { capture: true, passive: true });
  window.addEventListener("click", handleGestureUnlock, { capture: true, passive: true });
  window.addEventListener("pointerdown", handleGestureUnlock, { capture: true, passive: true });
  window.addEventListener("keydown", handleGestureUnlock, { capture: true, passive: true });
}

function detachUnlockListeners() {
  if (!unlockListening || typeof window === "undefined") return;
  unlockListening = false;
  window.removeEventListener("touchend", handleGestureUnlock, { capture: true });
  window.removeEventListener("click", handleGestureUnlock, { capture: true });
  window.removeEventListener("pointerdown", handleGestureUnlock, { capture: true });
  window.removeEventListener("keydown", handleGestureUnlock, { capture: true });
}

export function onAudioContextUnlocked(cb: UnlockListener): () => void {
  unlockListeners.add(cb);
  if (context && context.state === "running") {
    cb(context);
  }
  return () => {
    unlockListeners.delete(cb);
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
      silentBufferPlayed = false;
      if (context) {
        context.onstatechange = null;
        void context.close();
        context = null;
      }
    }
  };
}

export function unlockAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  configurePlaybackAudioSession();

  if (!context) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
    silentBufferPlayed = false;
    context.onstatechange = () => {
      if (!context) return;
      const state = context.state as string;
      if (state === "running") {
        detachUnlockListeners();
        notifyUnlocked(context);
      } else if ((state === "suspended" || state === "interrupted") && users > 0) {
        silentBufferPlayed = false;
        attachUnlockListeners();
      }
    };
  }

  const state = context.state as string;
  if (state === "suspended" || state === "interrupted") {
    void context
      .resume()
      .then(() => {
        if (context && context.state === "running") {
          playSilentUnlockBuffer(context);
          notifyUnlocked(context);
        }
      })
      .catch(() => undefined);
  }

  playSilentUnlockBuffer(context);
  if (context.state === "running") {
    notifyUnlocked(context);
  }
  return context;
}

export function getAudioContext(): AudioContext | null {
  return unlockAudioContext();
}
