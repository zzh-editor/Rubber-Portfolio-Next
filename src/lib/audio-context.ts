// 共享 Web Audio 上下文管理：按需创建并在首次用户交互时解锁

type AudioContextCtor = typeof AudioContext;

let context: AudioContext | null = null;
let users = 0;
let unlockListening = false;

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
      }
    }
  };
}

export function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!context) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  if (context.state === "suspended") {
    void context.resume().catch(() => undefined);
  }
  return context;
}
