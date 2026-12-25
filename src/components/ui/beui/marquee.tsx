// beui.dev/components/motion/marquee
import { Children, cloneElement, isValidElement, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface MarqueeProps {
  children: ReactNode;
  direction?: "left" | "right" | "up" | "down";
  speed?: number;
  pauseOnHover?: boolean;
  paused?: boolean;
  gap?: string;
  className?: string;
  fade?: boolean;
  repeat?: number;
}

export function Marquee({
  children,
  direction = "left",
  speed = 30,
  pauseOnHover = true,
  paused = false,
  gap = "1rem",
  className,
  fade = true,
  repeat = 2,
}: MarqueeProps) {
  const vertical = direction === "up" || direction === "down";
  const reverse = direction === "right" || direction === "down";
  const items = Children.toArray(children);

  return (
    <div
      data-marquee=""
      data-pause-on-hover={pauseOnHover ? "true" : "false"}
      data-paused={paused ? "true" : "false"}
      className={cn(
        "group/marquee relative flex overflow-hidden",
        vertical ? "flex-col" : "flex-row",
        fade &&
          !vertical &&
          "[mask-image:linear-gradient(to_right,transparent,rgb(0_0_0/0.45)_4%,black_9%,black_91%,rgb(0_0_0/0.45)_96%,transparent)]",
        fade &&
          vertical &&
          "[mask-image:linear-gradient(to_bottom,transparent,rgb(0_0_0/0.45)_4%,black_9%,black_91%,rgb(0_0_0/0.45)_96%,transparent)]",
        className
      )}
      style={{ "--gap": gap, gap } as CSSProperties}
    >
      {Array.from({ length: repeat }, (_, dup) => (
        <div
          key={dup}
          data-marquee-track=""
          aria-hidden={dup > 0}
          style={{
            animationDuration: `${speed}s`,
            animationDirection: reverse ? "reverse" : "normal",
            gap,
          }}
          className={cn(
            "flex shrink-0 items-center",
            vertical ? "flex-col animate-marquee-vertical" : "flex-row animate-marquee",
            pauseOnHover &&
              "group-hover/marquee:[animation-play-state:paused] group-focus-within/marquee:[animation-play-state:paused]",
            paused && "[animation-play-state:paused]"
          )}
        >
          {items.map((child, i) => {
            let renderedChild = child;
            if (dup > 0 && isValidElement<Record<string, unknown>>(child)) {
              const isInteractive =
                child.type === "button" ||
                child.type === "a" ||
                typeof child.props.onClick === "function" ||
                typeof child.props.href === "string";
              if (isInteractive) {
                renderedChild = cloneElement(child, { tabIndex: -1 });
              }
            }
            return (
              <div key={i} className="shrink-0">
                {renderedChild}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
