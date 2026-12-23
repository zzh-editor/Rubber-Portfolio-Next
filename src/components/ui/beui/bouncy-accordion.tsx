"use client";
// beui.dev/components/motion/bouncy-accordion

import {
  animate,
  motion,
  useReducedMotion,
  type Transition,
} from "motion/react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { EASE_OUT } from "@/lib/ease";
import { cn } from "@/lib/utils";

export type BouncyAccordionItem = {
  id: string;
  title: ReactNode;
  href?: string;
  hrefLabel?: string;
  subtitle?: ReactNode;
  period?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
};

export type BouncyAccordionClassNames = {
  root?: string;
  item?: string;
  trigger?: string;
  icon?: string;
  title?: string;
  chevron?: string;
  content?: string;
  description?: string;
};

export interface BouncyAccordionProps {
  items: BouncyAccordionItem[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  collapsible?: boolean;
  className?: string;
  classNames?: BouncyAccordionClassNames;
}

// Rows, cards and scale-corrected text share a transition so their edges
// stay joined. A close or switch uses the faster non-overshooting spring;
// opening from all-closed keeps the weighted bounce.
const EXPAND_TRANSITION: Transition = {
  type: "spring",
  duration: 0.58,
  bounce: 0.32,
};

const COLLAPSE_TRANSITION: Transition = {
  type: "spring",
  duration: 0.46,
  bounce: 0,
};

const DESCRIPTION_TRANSITION: Transition = {
  duration: 0.18,
  ease: EASE_OUT,
};

const CHEVRON_TRANSITION: Transition = {
  type: "spring",
  duration: 0.42,
  bounce: 0.28,
};

function useControllableAccordionValue({
  value,
  defaultValue,
  onValueChange,
}: {
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
}) {
  const [internalValue, setInternalValue] = useState(defaultValue ?? null);
  const isControlled = value !== undefined;
  const currentValue = isControlled ? value : internalValue;

  const setValue = useCallback(
    (next: string | null) => {
      if (!isControlled) {
        setInternalValue(next);
      }
      onValueChange?.(next);
    },
    [isControlled, onValueChange]
  );

  return [currentValue, setValue] as const;
}

type AccordionRowNodes = {
  row: HTMLDivElement;
  section: HTMLElement;
  content: HTMLDivElement;
};

function BouncyAccordionRow({
  item,
  open,
  hasAnyIcon,
  startsGroup,
  endsGroup,
  separatedFromPrevious,
  contentId,
  triggerId,
  reduce,
  layoutTransition,
  layoutDependency,
  classNames,
  onRegisterNodes,
  onToggle,
}: {
  item: BouncyAccordionItem;
  open: boolean;
  hasAnyIcon: boolean;
  startsGroup: boolean;
  endsGroup: boolean;
  separatedFromPrevious: boolean;
  contentId: string;
  triggerId: string;
  reduce: boolean | null;
  layoutTransition: Transition;
  layoutDependency: string | null;
  classNames?: BouncyAccordionClassNames;
  onRegisterNodes: (id: string, nodes: AccordionRowNodes | null) => void;
  onToggle: () => void;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [contentHeight, setContentHeight] = useState(0);

  useLayoutEffect(() => {
    const row = rowRef.current;
    const section = sectionRef.current;
    const content = contentRef.current;
    if (!row || !section || !content) return;
    onRegisterNodes(item.id, { row, section, content });
    return () => {
      onRegisterNodes(item.id, null);
    };
  }, [item.id, onRegisterNodes]);

  useLayoutEffect(() => {
    const node = contentRef.current;
    if (!node) return;

    const updateHeight = () => {
      setContentHeight(node.offsetHeight);
    };

    updateHeight();

    const observer = new ResizeObserver(updateHeight);
    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <motion.div
      ref={rowRef}
      layout={reduce ? false : "position"}
      layoutDependency={layoutDependency}
      initial={false}
      style={{ marginTop: separatedFromPrevious ? 12 : 0 }}
      transition={{ layout: layoutTransition }}
      className="relative"
    >
      <motion.div
        data-state={open ? "open" : "closed"}
        layout={!reduce}
        layoutDependency={layoutDependency}
        initial={false}
        animate={{
          borderTopLeftRadius: startsGroup ? 24 : 0,
          borderTopRightRadius: startsGroup ? 24 : 0,
          borderBottomLeftRadius: endsGroup ? 24 : 0,
          borderBottomRightRadius: endsGroup ? 24 : 0,
        }}
        transition={reduce ? { duration: 0 } : layoutTransition}
        style={{ originY: 0 }}
        className={cn(
          "overflow-hidden bg-neutral-100/90 dark-surface-1 text-neutral-900 dark:text-neutral-100 border border-neutral-200/70 dark:border-neutral-800/80 transition-colors",
          item.disabled && "opacity-50",
          classNames?.item
        )}
      >
        <motion.div
          layout={reduce ? false : "position"}
          layoutDependency={layoutDependency}
          transition={{ layout: layoutTransition }}
          style={{ originY: 0 }}
          className={cn(
            "relative flex min-h-[58px] w-full items-center justify-between gap-2 sm:gap-3 px-3 py-4 sm:px-5 text-left transition-colors select-none",
            !item.disabled && "hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50",
            classNames?.trigger
          )}
        >
          <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1">
            {item.icon ? (
              <span
                aria-hidden="true"
                className={cn(
                  "grid size-5 sm:size-6 shrink-0 place-items-center",
                  classNames?.icon
                )}
              >
                {item.icon}
              </span>
            ) : hasAnyIcon ? (
              <span
                aria-hidden="true"
                className={cn("size-5 sm:size-6 shrink-0", classNames?.icon)}
              />
            ) : null}
            <div className="min-w-0 flex-1">
              <div className="flex flex-nowrap items-center justify-between gap-1 sm:gap-2">
                <div className="flex items-center gap-0.5 sm:gap-1 min-w-0">
                  <h3
                    className={cn(
                      "text-[0.875rem] sm:text-base font-semibold text-neutral-900 dark:text-neutral-100 tracking-tight truncate",
                      classNames?.title
                    )}
                  >
                    <button
                      id={triggerId}
                      type="button"
                      disabled={item.disabled}
                      aria-expanded={open}
                      aria-controls={contentId}
                      onClick={onToggle}
                      className={cn(
                        "text-left outline-none cursor-pointer truncate max-w-full after:content-[''] after:absolute after:inset-0",
                        "focus-visible:after:outline-2 focus-visible:after:outline-offset-[-2px] focus-visible:after:outline-blue-600 dark:focus-visible:after:outline-blue-400",
                        item.disabled && "cursor-not-allowed"
                      )}
                    >
                      {item.title}
                    </button>
                  </h3>
                  {item.href ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`访问 ${item.hrefLabel ?? ""} 官网`}
                      title={`访问 ${item.hrefLabel ?? ""} 官网`}
                      className="relative z-10 inline-flex items-center justify-center size-4 sm:size-6 shrink-0 rounded-md text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-200/70 dark:hover:bg-neutral-700/70 transition-colors after:content-[''] after:absolute after:-inset-2 [@media(pointer:fine)]:after:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400"
                    >
                      <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </a>
                  ) : null}
                </div>
                <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                  {item.period ? (
                    <span className="text-[0.625rem] sm:text-xs font-mono tabular-nums tracking-tight sm:tracking-normal whitespace-nowrap text-neutral-600 dark:text-neutral-400 shrink-0">
                      {item.period}
                    </span>
                  ) : null}
                  <motion.span
                    aria-hidden="true"
                    animate={{ rotate: open ? 180 : 0 }}
                    transition={reduce ? { duration: 0 } : CHEVRON_TRANSITION}
                    className={cn(
                      "grid size-4 sm:size-5 shrink-0 place-items-center text-neutral-500 dark:text-neutral-400",
                      classNames?.chevron
                    )}
                  >
                    <ChevronDown className="size-4" />
                  </motion.span>
                </div>
              </div>
              {item.subtitle ? (
                <p className="text-[0.8125rem] text-neutral-600 dark:text-neutral-400 mt-0.5">
                  {item.subtitle}
                </p>
              ) : null}
            </div>
          </div>
        </motion.div>

        <section
          ref={sectionRef}
          id={contentId}
          aria-labelledby={triggerId}
          aria-hidden={!open}
          inert={!open}
          style={{ height: open && item.description ? contentHeight || "auto" : 0 }}
          className={cn("overflow-hidden", classNames?.content)}
        >
          <motion.div
            ref={contentRef}
            // The card clips this full-size layout node. Correcting only the
            // card scale avoids a one-pixel clip and its extreme text scale.
            layout={reduce ? false : "position"}
            layoutDependency={layoutDependency}
            initial={false}
            animate={{ opacity: open ? 1 : 0 }}
            transition={{
              opacity: reduce ? { duration: 0 } : DESCRIPTION_TRANSITION,
              layout: layoutTransition,
            }}
            style={{ originY: 0 }}
            className="px-5 pb-5 pt-1"
          >
            <div
              className={cn(
                "text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400",
                classNames?.description
              )}
            >
              {item.description}
            </div>
          </motion.div>
        </section>
      </motion.div>
    </motion.div>
  );
}

export function BouncyAccordion({
  items,
  value,
  defaultValue = null,
  onValueChange,
  collapsible = true,
  className,
  classNames,
}: BouncyAccordionProps) {
  const reduce = useReducedMotion();
  const baseId = useId();
  const rowNodesRef = useRef<Map<string, AccordionRowNodes>>(new Map());
  const scrollAnimRef = useRef<{ stop: () => void } | null>(null);
  const [activeValue, setActiveValue] = useControllableAccordionValue({
    value,
    defaultValue,
    onValueChange,
  });
  const activeIndex = items.findIndex((item) => item.id === activeValue);
  const hasAnyIcon = items.some((item) => Boolean(item.icon));
  const [prevActiveValue, setPrevActiveValue] = useState(activeValue);
  const layoutTransition =
    activeValue === null || prevActiveValue !== null
      ? COLLAPSE_TRANSITION
      : EXPAND_TRANSITION;

  if (prevActiveValue !== activeValue) {
    setPrevActiveValue(activeValue);
  }

  const registerRowNodes = useCallback((id: string, nodes: AccordionRowNodes | null) => {
    if (nodes) {
      rowNodesRef.current.set(id, nodes);
    } else {
      rowNodesRef.current.delete(id);
    }
  }, []);

  useEffect(() => {
    return () => {
      scrollAnimRef.current?.stop();
      scrollAnimRef.current = null;
    };
  }, []);

  const toggleItem = useCallback(
    (id: string) => {
      scrollAnimRef.current?.stop();
      scrollAnimRef.current = null;

      if (activeValue === id) {
        if (collapsible) {
          setActiveValue(null);
        }
        return;
      }

      // 在触发互斥收展前同步测量稳态几何，算出展开落定后的精确视口居中 scrollY
      const prevIndex = items.findIndex((item) => item.id === activeValue);
      const nextIndex = items.findIndex((item) => item.id === id);
      const nextNodes = rowNodesRef.current.get(id);
      let targetScroll: number | null = null;
      let startScrollY = 0;

      if (nextNodes && nextIndex >= 0 && typeof window !== "undefined") {
        startScrollY = window.scrollY;
        const vh = window.innerHeight;
        const rowRect = nextNodes.row.getBoundingClientRect();
        const curOpenSectionH = nextNodes.section.getBoundingClientRect().height;
        const headerH = Math.max(0, rowRect.height - curOpenSectionH);
        const targetContentH = nextNodes.content.offsetHeight;
        const finalCardH = headerH + targetContentH;

        const prevNodes =
          prevIndex >= 0 ? rowNodesRef.current.get(items[prevIndex].id) : undefined;
        const prevOpenSectionH = prevNodes
          ? prevNodes.section.getBoundingClientRect().height
          : 0;
        const collapsedAboveH = prevIndex >= 0 && prevIndex < nextIndex ? prevOpenSectionH : 0;

        let marginDeltaAbove = 0;
        let totalMarginDelta = 0;
        for (let k = 1; k < items.length; k++) {
          const oldSep = k === prevIndex || k - 1 === prevIndex ? 12 : 0;
          const newSep = k === nextIndex || k - 1 === nextIndex ? 12 : 0;
          const delta = newSep - oldSep;
          totalMarginDelta += delta;
          if (k <= nextIndex) marginDeltaAbove += delta;
        }

        const finalCardTop = startScrollY + rowRect.top - collapsedAboveH + marginDeltaAbove;
        const idealScroll =
          finalCardH <= vh - 48
            ? finalCardTop + finalCardH / 2 - vh / 2
            : finalCardTop - 24;

        const totalHeightDelta =
          targetContentH - curOpenSectionH - prevOpenSectionH + totalMarginDelta;
        const finalMaxScroll = Math.max(
          0,
          document.documentElement.scrollHeight + totalHeightDelta - vh
        );
        targetScroll = Math.max(0, Math.min(Math.round(idealScroll), finalMaxScroll));
      }

      setActiveValue(id);

      if (targetScroll === null || Math.abs(targetScroll - startScrollY) < 1) {
        return;
      }

      if (reduce) {
        requestAnimationFrame(() => {
          window.scrollTo({ top: targetScroll, behavior: "instant" });
        });
        return;
      }

      const cancelOnUserScroll = () => {
        scrollAnimRef.current?.stop();
        scrollAnimRef.current = null;
      };
      const cleanupListeners = () => {
        window.removeEventListener("wheel", cancelOnUserScroll);
        window.removeEventListener("touchmove", cancelOnUserScroll);
      };
      window.addEventListener("wheel", cancelOnUserScroll, { passive: true, once: true });
      window.addEventListener("touchmove", cancelOnUserScroll, { passive: true, once: true });

      const controls = animate(startScrollY, targetScroll, {
        duration: 0.46,
        ease: EASE_OUT,
        onUpdate: (value) => {
          window.scrollTo({ top: value, behavior: "instant" });
        },
        onComplete: cleanupListeners,
      });

      scrollAnimRef.current = {
        stop: () => {
          controls.stop();
          cleanupListeners();
        },
      };
    },
    [activeValue, collapsible, items, reduce, setActiveValue]
  );

  return (
    <div className={cn("w-full space-y-0", className, classNames?.root)}>
      {items.map((item, index) => {
        const open = activeValue === item.id;
        const previousIsOpen = activeIndex === index - 1;
        const nextIsOpen = activeIndex === index + 1;
        const startsGroup = open || index === 0 || previousIsOpen;
        const endsGroup = open || index === items.length - 1 || nextIsOpen;
        const separatedFromPrevious = index > 0 && (open || previousIsOpen);
        const contentId = `${baseId}-${item.id}-content`;
        const triggerId = `${baseId}-${item.id}-trigger`;

        return (
          <BouncyAccordionRow
            key={item.id}
            item={item}
            open={open}
            hasAnyIcon={hasAnyIcon}
            startsGroup={startsGroup}
            endsGroup={endsGroup}
            separatedFromPrevious={separatedFromPrevious}
            contentId={contentId}
            triggerId={triggerId}
            reduce={reduce}
            layoutTransition={layoutTransition}
            layoutDependency={activeValue}
            classNames={classNames}
            onRegisterNodes={registerRowNodes}
            onToggle={() => toggleItem(item.id)}
          />
        );
      })}
    </div>
  );
}
