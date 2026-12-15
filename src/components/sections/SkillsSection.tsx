"use client";

import React, { useState, useRef, useCallback, useSyncExternalStore } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { Marquee } from "@/components/ui/beui/marquee";

type SkillCategory = "software" | "others";

interface SkillItem {
  id: string;
  name: string;
  badge?: string;
}

const CATEGORIES: { id: SkillCategory; label: string; count: number }[] = [
  { id: "software", label: "软件", count: 13 },
  { id: "others", label: "其它", count: 6 },
];

const SKILL_DATA: Record<SkillCategory, SkillItem[]> = {
  software: [
    { id: "ae", name: "Adobe After Effects" },
    { id: "pr", name: "Adobe Premiere Pro" },
    { id: "ps", name: "Adobe Photoshop" },
    { id: "lr", name: "Lightroom" },
    { id: "capture-one", name: "Capture One" },
    { id: "davinci", name: "DaVinci Resolve" },
    { id: "fcp", name: "Final Cut Pro" },
    { id: "agents", name: "各类 Agent 的使用（OpenCode、Antigravity、Codex...）" },
    { id: "os", name: "Windows & macOS 的熟练使用" },
    { id: "markdown", name: "Markdown" },
    { id: "obs", name: "OBS" },
    { id: "cavalry", name: "Cavalry", badge: "学习中" },
    { id: "blender", name: "Blender", badge: "学习中" },
  ],
  others: [
    { id: "slr", name: "单反相机" },
    { id: "mirrorless", name: "微单相机" },
    { id: "gimbal", name: "稳定器" },
    { id: "lighting", name: "摄影布光" },
    { id: "coffee", name: "咖啡豆的烘焙和冲煮" },
    { id: "driver-c1", name: "C1 驾驶" },
  ],
};

const emptySubscribe = () => () => {};

function useMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function SkillsSection() {
  const [activeTab, setActiveTab] = useState<SkillCategory>("software");
  const mounted = useMounted();

  const tabRefs = useRef<Record<SkillCategory, HTMLButtonElement | null>>({
    software: null,
    others: null,
  });

  const currentSkills = SKILL_DATA[activeTab];

  // 仅超宽的“软件”分类拆分为上下两排无缝跑马灯；“其它”保持静态完整呈现
  const useMarquee = activeTab === "software";
  const half = Math.ceil(currentSkills.length / 2);
  const row1 = useMarquee ? currentSkills.slice(0, half) : currentSkills;
  const row2 = useMarquee ? currentSkills.slice(half) : [];

  const handleTabKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
      let nextIndex: number | null = null;
      if (e.key === "ArrowRight") {
        nextIndex = (idx + 1) % CATEGORIES.length;
      } else if (e.key === "ArrowLeft") {
        nextIndex = (idx - 1 + CATEGORIES.length) % CATEGORIES.length;
      } else if (e.key === "Home") {
        nextIndex = 0;
      } else if (e.key === "End") {
        nextIndex = CATEGORIES.length - 1;
      }
      if (nextIndex !== null) {
        e.preventDefault();
        const nextCat = CATEGORIES[nextIndex].id;
        setActiveTab(nextCat);
        tabRefs.current[nextCat]?.focus();
      }
    },
    []
  );

  const renderCapsule = (skill: SkillItem) => (
    <span
      key={skill.id}
      className="inline-flex w-auto items-center gap-1.5 px-4 py-1.5 rounded-full border border-neutral-200/90 bg-neutral-50 text-neutral-800 hover:bg-neutral-100/90 hover:border-neutral-300 dark-surface-1 dark:border-white/10 dark:text-neutral-200 dark:hover:border-white/20 text-xs sm:text-[0.8125rem] font-medium leading-none select-none transition-colors duration-150 shrink-0 whitespace-nowrap cursor-default"
    >
      <span>{skill.name}</span>
      {skill.badge && (
        <span className="text-[0.625rem] font-mono px-1.5 py-0.5 rounded-full bg-neutral-200/80 text-neutral-700 dark:bg-white/10 dark:text-neutral-300 leading-none">
          {skill.badge}
        </span>
      )}
    </span>
  );

  return (
    <section id="skills" className="w-full space-y-4 pt-2">
      {/* 标题 */}
      <div>
        <h2 className="text-xl leading-tight font-bold tracking-tight text-balance text-neutral-900 dark:text-neutral-100">
          技能
        </h2>
      </div>

      {/* 分类切换连体胶囊 Tablist */}
      <div
        role="tablist"
        aria-label="技能分类"
        className="inline-flex items-center p-1 rounded-full bg-neutral-100 dark-surface-1 border border-neutral-200/80 dark:border-neutral-700/80 shrink-0 select-none"
      >
        {CATEGORIES.map((cat, idx) => {
          const isActive = activeTab === cat.id;
          return (
            <button
              key={cat.id}
              ref={(el) => {
                tabRefs.current[cat.id] = el;
              }}
              id={`skills-tab-${cat.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              onClick={() => setActiveTab(cat.id)}
              className={cn(
                "relative rounded-full px-3.5 py-1.5 text-xs font-sans font-medium whitespace-nowrap transition-colors cursor-pointer select-none z-10 flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400",
                isActive
                  ? "text-white dark:text-neutral-900"
                  : "text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white"
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="skillsCategoryPill"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  className="absolute inset-0 rounded-full bg-neutral-900 dark:bg-white shadow-sm -z-10"
                />
              )}
              <span>{cat.label}</span>
              <span
                className={cn(
                  "text-[0.625rem] tabular-nums font-mono",
                  isActive ? "opacity-90" : "opacity-75"
                )}
              >
                ({cat.count})
              </span>
            </button>
          );
        })}
      </div>

      {/* 技能胶囊 Tabpanel：预留最小高度，杜绝切换“软件/其它”时底部文档高度跳动 */}
      <div
        role="tabpanel"
        aria-labelledby={`skills-tab-${activeTab}`}
        className="pt-1 min-h-[82px]"
      >
        <motion.div
          key={activeTab}
          initial={mounted ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.18 }}
        >
          {useMarquee ? (
            <div className="flex flex-col gap-2.5 py-1">
              <Marquee speed={28} direction="left" gap="0.625rem" fade pauseOnHover>
                {row1.map((skill) => renderCapsule(skill))}
              </Marquee>
              {row2.length > 0 && (
                <Marquee speed={34} direction="left" gap="0.625rem" fade pauseOnHover>
                  {row2.map((skill) => renderCapsule(skill))}
                </Marquee>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5 py-1">
              {currentSkills.map((skill) => renderCapsule(skill))}
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
}
