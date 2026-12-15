"use client";

import React, { useState, useEffect, useRef, useId, useCallback } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { motion, useReducedMotion, useMotionValue, animate } from "motion/react";
import { Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSound } from "@/lib/sound";
import { paperUnfoldSound, paperCrumpleSound } from "@/lib/sounds/paper";
import {
  computePaperStageLayout,
  type CrumpledPaperStageHandle,
  type PaperStageLayout,
} from "@/components/ui/crumpled-ball-3d";

const CrumpledPaperStage = dynamic(
  () => import("@/components/ui/crumpled-ball-3d").then((m) => m.CrumpledPaperStage),
  { ssr: false }
);

interface SocialItem {
  id: string;
  name: string;
  icon: string;
  url?: string;
  isCopy?: boolean;
  copyValue?: string;
}

const socialList: SocialItem[] = [
  {
    id: "xiaohongshu",
    name: "小红书",
    icon: "/images/social/小红书.svg",
    url: "https://xhslink.com/m/4VPfg578D0t",
  },
  {
    id: "bilibili",
    name: "Bilibili",
    icon: "/images/social/哔哩哔哩.svg",
    url: "https://space.bilibili.com/1516012",
  },
  {
    id: "instagram",
    name: "Instagram",
    icon: "/images/social/instagram.svg",
    url: "https://www.instagram.com/zzh.editor/",
  },
  {
    id: "wechat",
    name: "微信",
    icon: "/images/social/weixin_mw.svg",
    isCopy: true,
    copyValue: "Rubber_WeChat_ID",
  },
];

export function CrumpledPaperFooter() {
  const [isVisible, setIsVisible] = useState(false);
  const [hasRevealedOnce, setHasRevealedOnce] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [copiedWeChat, setCopiedWeChat] = useState(false);
  const [webglOk, setWebglOk] = useState(true);
  const [stageLayout, setStageLayout] = useState<PaperStageLayout | null>(null);

  const shouldReduceMotion = useReducedMotion();
  const contactDialogRef = useRef<HTMLDialogElement>(null);
  const stageHandleRef = useRef<CrumpledPaperStageHandle | null>(null);
  const pressedOutsideRef = useRef(false);
  const contactTitleId = useId();

  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);

  const playUnfold = useSound(paperUnfoldSound);
  const playCrumple = useSound(paperCrumpleSound);
  const prevOpenRef = useRef(false);

  // 使用 IntersectionObserver 检测底部技能/开源板块，到达时滚入纸团并按需加载 WebGL 舞台
  useEffect(() => {
    const targetEl =
      document.getElementById("skills") || document.getElementById("opensource");
    if (!targetEl) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const shouldShow = entry.isIntersecting;
        setIsVisible(shouldShow);
        if (shouldShow) {
          setHasRevealedOnce(true);
          setStageLayout(computePaperStageLayout(window.innerWidth, window.innerHeight));
        } else {
          setIsOpen(false);
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0 }
    );

    observer.observe(targetEl);
    return () => observer.disconnect();
  }, []);

  // 窗口缩放时保持降级布局参数与 WebGL 舞台同步
  useEffect(() => {
    const onResize = () => {
      setStageLayout(computePaperStageLayout(window.innerWidth, window.innerHeight));
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // 同步原生 <dialog> 模态开关状态
  useEffect(() => {
    const dialog = contactDialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // 仅在联系信笺收起（揉搓成团）时触发揉纸音效；展开音效由点击手势直接触发
  useEffect(() => {
    if (prevOpenRef.current && !isOpen) {
      playCrumple();
    }
    prevOpenRef.current = isOpen;
  }, [isOpen, playCrumple]);

  const handleCopyWeChat = async (val?: string) => {
    if (!val) return;
    try {
      await navigator.clipboard.writeText(val);
      setCopiedWeChat(true);
      setTimeout(() => setCopiedWeChat(false), 2400);
    } catch {
      // 容错兜底
    }
  };

  const resetTilt = useCallback(() => {
    stageHandleRef.current?.tilt(0, 0);
    animate(tiltX, 0, { duration: 0.45, ease: "easeOut" });
    animate(tiltY, 0, { duration: 0.45, ease: "easeOut" });
  }, [tiltX, tiltY]);

  const handleSheetPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || shouldReduceMotion || !webglOk) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    stageHandleRef.current?.tilt(nx, ny);
    animate(tiltX, -ny * 2.5, { duration: 0.45, ease: "easeOut" });
    animate(tiltY, nx * 3.1, { duration: 0.45, ease: "easeOut" });
  };

  const isOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>, dialog: HTMLDialogElement) => {
    const r = dialog.getBoundingClientRect();
    return (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    );
  };

  const avatarTopClearance = 36;
  const fallbackSheetStyle = stageLayout
    ? {
        left: `${stageLayout.openX - stageLayout.sheetW / 2}px`,
        top: `${Math.max(8, stageLayout.openY - stageLayout.sheetH / 2 - avatarTopClearance)}px`,
        width: `${stageLayout.sheetW}px`,
        height: `${stageLayout.sheetH + avatarTopClearance}px`,
      }
    : undefined;

  const isFlatFallback = !webglOk || !!shouldReduceMotion;

  return (
    <>
      {/* 1. 背景压暗遮罩：位于页面内容（含 z-30 主题切换）之上、WebGL 3D 纸张舞台之下 */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={isOpen ? { opacity: 1 } : { opacity: 0 }}
        transition={{ duration: shouldReduceMotion ? 0.14 : isOpen ? 0.42 : 0.55, ease: "easeOut" }}
        className="fixed inset-0 z-40 pointer-events-none bg-black/48 dark:bg-black/72 backdrop-blur-[2px]"
      />

      {/* 2. 全屏 3D 纸团与展开信笺 WebGL 舞台 */}
      {hasRevealedOnce && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[45] pointer-events-none overflow-hidden"
        >
          <CrumpledPaperStage
            isVisible={isVisible}
            isOpen={isOpen}
            reducedMotion={!!shouldReduceMotion}
            stageHandleRef={stageHandleRef}
            onLayoutChange={setStageLayout}
            onWebGLStatus={setWebglOk}
            className="size-full"
          />
        </div>
      )}

      {/* 3. 右下角隐形交互热区（精准重合 3D 纸团停驻位置）；WebGL 不可用时提供简化纸球兜底外观 */}
      <button
        type="button"
        onClick={() => {
          if (!stageLayout) {
            setStageLayout(computePaperStageLayout(window.innerWidth, window.innerHeight));
          }
          playUnfold();
          setIsOpen(true);
        }}
        aria-label="展开联系方式与个人信息"
        aria-hidden={!isVisible || isOpen}
        tabIndex={isVisible && !isOpen ? 0 : -1}
        className={cn(
          "fixed bottom-6 right-5 sm:right-8 z-[46] size-20 sm:size-[68px] rounded-full select-none transition-transform duration-300",
          "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400",
          !webglOk && "bg-[#f6f3eb] border border-stone-300 shadow-lg",
          isVisible && !isOpen
            ? "pointer-events-auto cursor-pointer hover:scale-105 active:scale-95"
            : "pointer-events-none opacity-0"
        )}
      />

      {/* 4. 原生模态 <dialog>：在展开后的 3D 信笺纸面上呈现联系内容 */}
      <dialog
        ref={contactDialogRef}
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby={contactTitleId}
        style={fallbackSheetStyle}
        onClose={() => {
          resetTilt();
          setIsOpen(false);
        }}
        onPointerDown={(e) => {
          if (!("closedBy" in HTMLDialogElement.prototype)) {
            pressedOutsideRef.current = isOutsideDialog(e, e.currentTarget);
          }
        }}
        onPointerUp={(e) => {
          if (
            !("closedBy" in HTMLDialogElement.prototype) &&
            pressedOutsideRef.current &&
            isOutsideDialog(e, e.currentTarget)
          ) {
            setIsOpen(false);
          }
          pressedOutsideRef.current = false;
        }}
        className="fixed m-0 border-0 bg-transparent p-0 pt-9 overflow-visible max-w-none max-h-none open:block backdrop:bg-transparent"
      >
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: isFlatFallback ? 0.94 : 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              delay: isFlatFallback ? 0 : 0.42,
              duration: isFlatFallback ? 0.16 : 0.34,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={
              isFlatFallback
                ? undefined
                : {
                    rotateX: tiltX,
                    rotateY: tiltY,
                    transformPerspective: 900,
                  }
            }
            onPointerMove={handleSheetPointerMove}
            onPointerLeave={resetTilt}
            className={cn(
              "relative size-full p-4 min-[370px]:p-5 sm:p-6 flex flex-col font-sans select-none",
              isFlatFallback &&
                "rounded-[3px] bg-[#f6f3eb] border border-stone-300/80 shadow-[0_20px_50px_rgba(0,0,0,0.35)]"
            )}
          >
            {/* 头像 logo.png：右边缘对齐信笺内容边缘，一半透出纸张上缘 */}
            <div className="absolute -top-7 min-[370px]:-top-8 sm:-top-9 right-4 min-[370px]:right-5 sm:right-6 size-14 min-[370px]:size-16 sm:size-18 rounded-full border-2 border-[#f6f3eb] shadow-md ring-1 ring-stone-900/10 overflow-hidden bg-white z-20 pointer-events-none">
              <Image
                src="/images/logo.png"
                alt=""
                width={72}
                height={72}
                className="size-full object-cover"
                unoptimized
              />
            </div>

            {/* 姓名、职位与 MAIL / PHONE */}
            <div className="pt-0.5 min-[370px]:pt-1 pr-16 min-[370px]:pr-20">
              <h1
                id={contactTitleId}
                className="text-lg min-[370px]:text-xl leading-tight font-bold tracking-tight text-stone-900"
              >
                张壮浩
              </h1>
              <p className="text-xs text-stone-600 mt-0.5">视频团队负责人</p>
            </div>

            <div className="mt-2.5 min-[370px]:mt-4 sm:mt-5 space-y-1.5 min-[370px]:space-y-2.5 font-mono text-[11px] min-[370px]:text-xs select-text">
              <div className="flex items-center justify-between border-b border-stone-900/12 pb-1.5 min-[370px]:pb-2">
                <span className="text-[0.6875rem] font-semibold tracking-wider text-stone-600 uppercase select-none">
                  MAIL
                </span>
                <a
                  href="mailto:zzh.editor@gmail.com"
                  className="text-stone-900 hover:text-blue-700 transition-colors font-medium rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  zzh.editor@gmail.com
                </a>
              </div>
              <div className="flex items-center justify-between border-b border-stone-900/12 pb-1.5 min-[370px]:pb-2 pt-0.5">
                <span className="text-[0.6875rem] font-semibold tracking-wider text-stone-600 uppercase select-none">
                  PHONE
                </span>
                <a
                  href="tel:+8619042941411"
                  className="text-stone-900 hover:text-blue-700 transition-colors font-medium tabular-nums rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  +8619042941411
                </a>
              </div>
            </div>

            {/* 社交图标与下载简历 */}
            <div className="mt-2.5 min-[370px]:mt-4 flex items-center justify-around py-0.5 min-[370px]:py-1">
              {socialList.map((social) => {
                if (social.isCopy) {
                  return (
                    <button
                      key={social.id}
                      type="button"
                      onClick={() => handleCopyWeChat(social.copyValue)}
                      aria-label="复制微信号"
                      title="点击复制微信"
                      className="p-2 min-[370px]:p-2.5 rounded-lg transition-transform duration-200 hover:scale-125 active:scale-95 cursor-pointer relative focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                    >
                      <Image
                        src={social.icon}
                        alt=""
                        width={24}
                        height={24}
                        className="size-6 object-contain"
                        unoptimized
                      />
                      {copiedWeChat && (
                        <span
                          role="status"
                          aria-live="polite"
                          className="absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded text-[0.625rem] font-medium bg-blue-600 text-white whitespace-nowrap shadow-sm pointer-events-none"
                        >
                          微信号已复制
                        </span>
                      )}
                    </button>
                  );
                }

                return (
                  <a
                    key={social.id}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`访问 ${social.name}`}
                    title={social.name}
                    className="p-2 min-[370px]:p-2.5 rounded-lg transition-transform duration-200 hover:scale-125 active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    <Image
                      src={social.icon}
                      alt=""
                      width={24}
                      height={24}
                      className="size-6 object-contain"
                      unoptimized
                    />
                  </a>
                );
              })}
            </div>

            <div className="mt-2.5 min-[370px]:mt-4">
              <a
                href="/Rubber-Resume.pdf"
                download="张壮浩-个人简历.pdf"
                className="w-full flex items-center justify-center gap-2 py-2 min-[370px]:py-2.5 px-4 rounded-xl bg-stone-900 text-[#faf8f5] hover:bg-stone-800 transition-colors text-xs font-medium shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <Download className="size-3.5" aria-hidden="true" />
                <span>下载简历 (PDF)</span>
              </a>
            </div>
          </motion.div>
        )}
      </dialog>
    </>
  );
}
