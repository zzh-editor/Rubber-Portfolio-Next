"use client";

import React, { useEffect, useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

let activeMediaPauseCount = 0;
let lastInputModality: "keyboard" | "pointer" = "pointer";
let modalityTrackingAttached = false;

function ensureInputModalityTracking() {
  if (modalityTrackingAttached || typeof window === "undefined") return;
  modalityTrackingAttached = true;

  const onKeyDown = (e: KeyboardEvent) => {
    if (
      e.key === "Tab" ||
      e.key === "Enter" ||
      e.key === " " ||
      e.key === "Escape" ||
      e.key.startsWith("Arrow")
    ) {
      lastInputModality = "keyboard";
    }
  };
  const onPointer = () => {
    lastInputModality = "pointer";
  };

  window.addEventListener("keydown", onKeyDown, { capture: true, passive: true });
  window.addEventListener("pointerdown", onPointer, { capture: true, passive: true });
  window.addEventListener("touchstart", onPointer, { capture: true, passive: true });
}

function syncBackgroundMediaPause(delta: 1 | -1) {
  if (typeof window === "undefined") return;
  activeMediaPauseCount = Math.max(0, activeMediaPauseCount + delta);
  window.dispatchEvent(
    new CustomEvent("gallery-visibility-change", {
      detail: { isOpen: activeMediaPauseCount > 0 },
    })
  );
}

function isOutsideDialog(e: React.PointerEvent<HTMLDialogElement>, dialog: HTMLDialogElement) {
  const r = dialog.getBoundingClientRect();
  return (
    e.clientX < r.left ||
    e.clientX > r.right ||
    e.clientY < r.top ||
    e.clientY > r.bottom
  );
}

function isBackdropPointerEvent(
  e: React.PointerEvent<HTMLDialogElement>,
  dialog: HTMLDialogElement
) {
  return e.target === dialog || isOutsideDialog(e, dialog);
}

export interface ModalShellProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRequestClose?: () => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  dialogRef?: React.RefObject<HTMLDialogElement | null>;
  dismissOnBackdrop?: boolean;
  pauseBackgroundMedia?: boolean;
  className?: string;
  style?: React.CSSProperties;
  onPointerDownCapture?: React.PointerEventHandler<HTMLDialogElement>;
  children: React.ReactNode;
}

/**
 * 全站统一原生 Top-Layer <dialog> 模态容器：
 * 1. 默认聚焦无描边弹窗面板而非内部首个链接/按钮，彻底杜绝意外蓝框；
 * 2. 同步 useLayoutEffect 开关弹窗，兼容 View Transitions 与 flushSync；
 * 3. 关闭后通过 requestAnimationFrame 安全归还焦点。
 */
export function ModalShell({
  open,
  onOpenChange,
  onRequestClose,
  ariaLabel,
  ariaLabelledBy,
  initialFocusRef,
  dialogRef: externalRef,
  dismissOnBackdrop = true,
  pauseBackgroundMedia = false,
  className,
  style,
  onPointerDownCapture,
  children,
}: ModalShellProps) {
  const internalRef = useRef<HTMLDialogElement>(null);
  const resolvedRef = externalRef ?? internalRef;
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const pointerInvokerRef = useRef<HTMLElement | null>(null);
  const pressedOutsideRef = useRef(false);
  const supportsClosedBy =
    typeof HTMLDialogElement !== "undefined" && "closedBy" in HTMLDialogElement.prototype;
  const useJsBackdropDismiss = dismissOnBackdrop && (Boolean(onRequestClose) || !supportsClosedBy);

  useEffect(() => {
    ensureInputModalityTracking();
  }, []);

  useLayoutEffect(() => {
    const dialog = resolvedRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        const active = document.activeElement;
        const openedViaKeyboard =
          lastInputModality === "keyboard" ||
          (active instanceof HTMLElement && active.matches(":focus-visible"));
        returnFocusRef.current =
          openedViaKeyboard && active instanceof HTMLElement ? active : null;
        pointerInvokerRef.current =
          !openedViaKeyboard && active instanceof HTMLElement ? active : null;
        dialog.showModal();
        const focusTarget = initialFocusRef?.current ?? dialog;
        focusTarget.focus({ preventScroll: true });
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, resolvedRef, initialFocusRef]);

  useEffect(() => {
    if (!open || !pauseBackgroundMedia) return;
    syncBackgroundMediaPause(1);
    return () => {
      syncBackgroundMediaPause(-1);
    };
  }, [open, pauseBackgroundMedia]);

  const restoreFocus = () => {
    const target = returnFocusRef.current;
    const pointerInvoker = pointerInvokerRef.current;
    returnFocusRef.current = null;
    pointerInvokerRef.current = null;
    if (!target) {
      // 原生 dialog.close() 会自动将焦点还给触发按钮，在 iOS/桌面 Safari 上触发残留 :focus-visible 蓝框
      if (pointerInvoker && lastInputModality === "pointer") {
        requestAnimationFrame(() => {
          if (
            document.activeElement === pointerInvoker &&
            lastInputModality === "pointer"
          ) {
            pointerInvoker.blur();
          }
        });
      }
      return;
    }
    requestAnimationFrame(() => {
      if (
        target.isConnected &&
        target.getAttribute("aria-hidden") !== "true" &&
        !target.closest("[inert]")
      ) {
        target.focus({ preventScroll: true });
      }
    });
  };

  return (
    <dialog
      ref={resolvedRef}
      tabIndex={-1}
      {...(dismissOnBackdrop && !onRequestClose
        ? ({ closedby: "any" } as Record<string, string>)
        : {})}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      style={style}
      onCancel={(e) => {
        if (!dismissOnBackdrop) {
          e.preventDefault();
          return;
        }
        if (onRequestClose) {
          e.preventDefault();
          e.stopPropagation();
          onRequestClose();
          return;
        }
        e.stopPropagation();
      }}
      onClose={(e) => {
        e.stopPropagation();
        if (open) onOpenChange(false);
        restoreFocus();
      }}
      onPointerDownCapture={onPointerDownCapture}
      onPointerDown={(e) => {
        if (useJsBackdropDismiss && (e.button === 0 || e.pointerType !== "mouse")) {
          pressedOutsideRef.current = isBackdropPointerEvent(e, e.currentTarget);
        }
      }}
      onPointerUp={(e) => {
        if (
          useJsBackdropDismiss &&
          pressedOutsideRef.current &&
          isBackdropPointerEvent(e, e.currentTarget)
        ) {
          if (onRequestClose) {
            onRequestClose();
          } else {
            onOpenChange(false);
          }
        }
        pressedOutsideRef.current = false;
      }}
      className={cn("outline-none", className)}
    >
      {children}
    </dialog>
  );
}
