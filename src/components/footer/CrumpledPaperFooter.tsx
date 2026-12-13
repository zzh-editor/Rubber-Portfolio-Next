"use client";

import React, { useState, useEffect, useRef, useId } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSound } from "@/lib/sound";
import { paperUnfoldSound, paperCrumpleSound } from "@/lib/sounds/paper";

const CrumpledBall3DCanvas = dynamic(
  () => import("@/components/ui/crumpled-ball-3d").then((m) => m.CrumpledBall3DCanvas),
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

  const shouldReduceMotion = useReducedMotion();
  const contactDialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);
  const contactTitleId = useId();

  const playUnfold = useSound(paperUnfoldSound);
  const playCrumple = useSound(paperCrumpleSound);
  const prevOpenRef = useRef(false);

  // 使用 IntersectionObserver 检测底部技能/开源板块，替代 scroll + getBoundingClientRect()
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
        } else {
          setIsOpen(false);
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0 }
    );

    observer.observe(targetEl);
    return () => observer.disconnect();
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

  // 仅在联系卡片收起（揉搓成团）时触发揉纸音效；展开音效由点击手势直接触发
  useEffect(() => {
    if (prevOpenRef.current && !isOpen) {
      playCrumple();
    }
    prevOpenRef.current = isOpen;
  }, [isOpen, playCrumple]);

  // 微信复制交互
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

  // Safari 等不支持 dialog.closedBy 的浏览器降级 light-dismiss
  const isOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>, dialog: HTMLDialogElement) => {
    const r = dialog.getBoundingClientRect();
    return (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    );
  };

  return (
    <>
      {/* 1. 纸团容器 */}
      <motion.div
        initial={shouldReduceMotion ? { opacity: 0 } : { x: 340, rotate: 520, opacity: 0 }}
        animate={
          isVisible
            ? { x: 0, rotate: 0, opacity: 1 }
            : shouldReduceMotion
              ? { opacity: 0 }
              : { x: 340, rotate: 520, opacity: 0 }
        }
        transition={
          shouldReduceMotion
            ? { duration: 0.15 }
            : isVisible
              ? {
                  x: { duration: 1.25, ease: [0.08, 0.82, 0.17, 1] },
                  rotate: { duration: 1.25, ease: [0.08, 0.82, 0.17, 1] },
                  opacity: { duration: 0.4 },
                }
              : {
                  x: { duration: 0.85, ease: [0.38, 0, 0.72, 0] },
                  rotate: { duration: 0.85, ease: [0.38, 0, 0.72, 0] },
                  opacity: { duration: 0.35 },
                }
        }
        className="fixed bottom-6 right-5 sm:right-8 z-40 select-none"
      >
        {/* 逼真 3D 纸团按钮 */}
        <button
          type="button"
          onClick={() => {
            playUnfold();
            setIsOpen(true);
          }}
          aria-label="展开联系方式与个人信息"
          className={cn(
            "relative size-20 sm:size-24 rounded-full cursor-pointer transition-all duration-300",
            "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400",
            isOpen
              ? "opacity-0 pointer-events-none scale-75"
              : "opacity-100 hover:scale-105 active:scale-95"
          )}
        >
          {hasRevealedOnce && (
            <CrumpledBall3DCanvas className="size-full filter drop-shadow-[0_12px_24px_rgba(0,0,0,0.3)] dark:drop-shadow-[0_0_28px_rgba(255,255,255,0.22)]" />
          )}
        </button>
      </motion.div>

      {/* 2. 原生模态 <dialog> 联系卡片 */}
      <dialog
        ref={contactDialogRef}
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby={contactTitleId}
        onClose={() => setIsOpen(false)}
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
        className="fixed m-0 left-auto top-auto bottom-6 right-5 sm:right-8 border-0 bg-transparent p-0 pt-9 overflow-visible max-w-none max-h-none open:block backdrop:bg-black/60 dark:backdrop:bg-black/80 backdrop:backdrop-blur-[2px]"
      >
        {isOpen && (
          <motion.div
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.82, y: 20, x: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0, x: 0 }}
            transition={
              shouldReduceMotion
                ? { duration: 0.12 }
                : { type: "spring", damping: 25, stiffness: 240 }
            }
            style={{ transformOrigin: "bottom right" }}
            className="relative w-[88vw] max-w-[340px] sm:w-[350px] rounded-2xl bg-[#faf8f5] dark-surface-3 border border-neutral-300/80 dark:border-neutral-700/80 p-5 sm:p-6 shadow-[0_20px_50px_rgba(0,0,0,0.35)] font-sans"
          >
            {/* 头像 logo.png：右边缘对齐卡片内容边缘，一半透出面板顶部 */}
            <div className="absolute -top-8 sm:-top-9 right-5 sm:right-6 size-16 sm:size-18 rounded-full border-2 border-[#faf8f5] dark:border-[#242424] shadow-lg ring-1 ring-black/10 overflow-hidden bg-white z-20 pointer-events-none">
              <Image
                src="/images/logo.png"
                alt=""
                width={72}
                height={72}
                className="size-full object-cover"
                unoptimized
              />
            </div>

            {/* 姓名与职位 */}
            <div className="pt-1">
              <h1
                id={contactTitleId}
                className="text-xl leading-tight font-bold tracking-tight text-neutral-900 dark:text-neutral-100"
              >
                张壮浩
              </h1>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-0.5">
                视频团队负责人
              </p>
            </div>

            {/* 联系方式：MAIL 与 PHONE 各一行 */}
            <div className="mt-4 space-y-2.5 font-mono text-xs select-text">
              <div className="flex items-center justify-between border-b border-neutral-200/60 dark:border-neutral-800/80 pb-2">
                <span className="text-[0.6875rem] font-semibold tracking-wider text-neutral-600 dark:text-neutral-400 uppercase select-none">
                  MAIL
                </span>
                <a
                  href="mailto:zzh.editor@gmail.com"
                  className="text-neutral-800 dark:text-neutral-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400"
                >
                  zzh.editor@gmail.com
                </a>
              </div>
              <div className="flex items-center justify-between pt-0.5">
                <span className="text-[0.6875rem] font-semibold tracking-wider text-neutral-600 dark:text-neutral-400 uppercase select-none">
                  PHONE
                </span>
                <a
                  href="tel:+8619042941411"
                  className="text-neutral-800 dark:text-neutral-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium tabular-nums rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400"
                >
                  +8619042941411
                </a>
              </div>
            </div>

            {/* 4 个社交主页横向一排纯 icon */}
            <div className="mt-5 flex items-center justify-around py-1">
              {socialList.map((social) => {
                if (social.isCopy) {
                  return (
                    <button
                      key={social.id}
                      type="button"
                      onClick={() => handleCopyWeChat(social.copyValue)}
                      aria-label="复制微信号"
                      title="点击复制微信"
                      className="p-1.5 rounded-lg transition-transform duration-200 hover:scale-125 active:scale-95 cursor-pointer relative focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400"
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
                    className="p-1.5 rounded-lg transition-transform duration-200 hover:scale-125 active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400"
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

            {/* 下载简历 (PDF) 按钮 */}
            <div className="mt-5">
              <a
                href="/Rubber-Resume.pdf"
                download="张壮浩-个人简历.pdf"
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors text-xs font-medium shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400"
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
