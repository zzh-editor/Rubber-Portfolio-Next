import React from "react";
import { SITE_PROFILE } from "@/data/site-content";

export function HeroIntro() {
  const greeting = SITE_PROFILE.greeting;
  const hasWave = greeting.startsWith("👋");
  const restGreeting = hasWave ? greeting.slice("👋".length) : greeting;

  return (
    <div className="w-full text-left select-text space-y-4">
      {/* 问候与姓名 */}
      <h1 className="text-2xl sm:text-[1.75rem] leading-tight font-bold tracking-tight text-balance text-neutral-900 dark:text-neutral-100">
        {hasWave ? (
          <>
            <span data-hero-wave-anchor="" className="inline-block origin-[70%_70%]">
              👋
            </span>
            {restGreeting}
          </>
        ) : (
          greeting
        )}
      </h1>

      {/* 经历与目前状态 */}
      <div className="space-y-4 pt-1">
        <div className="text-base leading-relaxed text-neutral-600 dark:text-neutral-400 font-normal space-y-1">
          {SITE_PROFILE.heroBioLines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        <p className="text-base leading-relaxed text-neutral-600 dark:text-neutral-400 font-normal">
          {SITE_PROFILE.heroStatusLine}
        </p>
      </div>
    </div>
  );
}
