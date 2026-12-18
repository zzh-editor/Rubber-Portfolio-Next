"use client";

import React from "react";
import Image from "next/image";
import { BouncyAccordion, type BouncyAccordionItem } from "@/components/ui/beui/bouncy-accordion";
import { ArrowUpRight } from "lucide-react";
import { WORK_EXPERIENCES } from "@/data/site-content";

export function ExperienceScaffoldSection() {
  const accordionItems: BouncyAccordionItem[] = WORK_EXPERIENCES.map((exp) => {
    // 渲染图标：仅当有真实 favicon 时展示且不带外线框，否则不展示任何占位图标
    const iconElement = exp.favicon ? (
      <Image
        src={exp.favicon}
        alt=""
        width={20}
        height={20}
        className="size-5 object-contain"
        unoptimized
      />
    ) : undefined;

    // 渲染时间：若包含“至今”则仅保留蓝色强调，不附加阴影辉光
    const periodElement = exp.period.includes("至今") ? (
      <span className="font-mono tabular-nums">
        <span>{exp.period.replace("至今", "")}</span>
        <span className="text-blue-600 dark:text-[#3b82f6] font-semibold">
          至今
        </span>
      </span>
    ) : (
      <span className="font-mono tabular-nums">{exp.period}</span>
    );

    return {
      id: exp.id,
      title: exp.company,
      href: exp.url,
      hrefLabel: exp.company,
      subtitle: exp.role,
      period: periodElement,
      icon: iconElement,
      description: (
        <div className="space-y-4 pt-2">
          {/* 公司业务背景描述 */}
          <p className="text-sm leading-relaxed text-pretty text-neutral-600 dark:text-neutral-400">
            {exp.description}
          </p>

          {/* 技能/领域标签 */}
          {exp.tags && exp.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {exp.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-xs font-mono px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-200/70 dark:border-neutral-700/60"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* 完整亮点细项 */}
          {exp.highlights.length > 0 && (
            <div className="space-y-3.5 pt-1">
              {exp.highlights.map((hl) => (
                <div key={hl.label} className="space-y-1.5">
                  <h4 className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                    {hl.label}
                  </h4>
                  <ul className="space-y-1.5 pl-1">
                    {hl.items.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-sm leading-relaxed text-pretty">
                        <span className="text-neutral-500 dark:text-neutral-400 select-none shrink-0" aria-hidden="true">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  {/* AI 提效细分项下附带 4 个开源项目按钮（严格单排排列、紧凑尺寸、微型外链图标） */}
                  {hl.label.includes("AI 提效") && exp.openSourceRepos && exp.openSourceRepos.length > 0 && (
                    <div className="flex flex-nowrap items-center gap-1.5 pt-2 pl-3 overflow-x-auto no-scrollbar">
                      {exp.openSourceRepos.map((repo) => (
                        <a
                          key={repo.name}
                          href={repo.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white dark-surface-2 text-neutral-900 dark:text-neutral-100 border border-neutral-200/90 dark:border-neutral-800 text-xs font-medium hover:bg-neutral-50 dark:hover:brightness-110 transition-all cursor-pointer shadow-2xs active:scale-95 shrink-0 group whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400"
                        >
                          <span>{repo.name}</span>
                          <ArrowUpRight className="size-2.5 text-neutral-500 dark:text-neutral-400 group-hover:text-neutral-800 dark:group-hover:text-neutral-200 transition-colors shrink-0" strokeWidth={2.2} aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* 早期经历项 */}
          {exp.earlyItems && exp.earlyItems.length > 0 && (
            <ul className="space-y-1.5 pl-1 pt-1">
              {exp.earlyItems.map((eItem) => (
                <li key={eItem} className="flex items-start gap-2 text-sm leading-relaxed text-pretty">
                  <span className="text-neutral-500 dark:text-neutral-400 select-none shrink-0" aria-hidden="true">•</span>
                  <span>{eItem}</span>
                </li>
              ))}
            </ul>
          )}
          {/* TodayWellSpent 专属入口：查看所有拍摄照片（亮色下白底黑字、暗色下黑底白字） */}
          {exp.id === "today-well-spent" && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent("open-gallery", {
                      detail: { category: "tws" },
                    })
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark-surface-2 text-neutral-900 dark:text-neutral-100 border border-neutral-200/90 dark:border-neutral-800 text-xs font-medium hover:bg-neutral-50 dark:hover:brightness-110 transition-all cursor-pointer shadow-2xs active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400"
              >
                <span>👀 看看照片</span>
              </button>
            </div>
          )}
        </div>
      ),
    };
  });

  return (
    <section id="work" className="w-full space-y-4 pt-2">
      {/* 标题 */}
      <div>
        <h2 className="text-xl leading-tight font-bold tracking-tight text-balance text-neutral-900 dark:text-neutral-100">
          工作
        </h2>
      </div>

      {/* Bouncy Accordion 组件 */}
      <BouncyAccordion items={accordionItems} defaultValue={WORK_EXPERIENCES[0]?.id} />
    </section>
  );
}
