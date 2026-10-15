"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface CardScrollerProps {
  children: React.ReactNode;
  /** Accessible label for the scroll-forward control */
  ariaLabel: string;
  /** Accessible label for the scroll-back control */
  ariaLabelBack: string;
  /** Tailwind gap utility between cards */
  gapClassName?: string;
  /**
   * Scroll by one card instead of a fixed 320 px. Set it where the cards are
   * sized as a fraction of the row, so a click always lands on a card edge
   * rather than part-way through one.
   */
  stepByCard?: boolean;
  /**
   * Background/text utilities for the two controls. The default reads on the
   * light sections; a dark band passes its own, since `bg-t-dark` on
   * `bg-t-dark` would be invisible.
   */
  controlClassName?: string;
}

/** Shared by all three control instances; only the side and tone differ. */
const CONTROL_BASE =
  "absolute top-1/2 -translate-y-1/2 w-9 h-9 rounded-full items-center justify-center transition-colors duration-200 shadow-md hidden lg:flex";

const FALLBACK_STEP_PX = 320;

/**
 * Horizontally scrollable card row shared by the Expeditions, Journal and
 * Current Conditions sections. The forward and back controls actually scroll
 * the row (previously a decorative, non-functional button). Native swipe
 * covers touch devices.
 *
 * `min-w-0` on the wrapper overrides a flex item's default `min-width: auto`,
 * which would otherwise size it to the full width of the card track — pushing
 * the row and the scroll control past the section instead of scrolling.
 */
export default function CardScroller({
  children,
  ariaLabel,
  ariaLabelBack,
  gapClassName = "gap-4",
  stepByCard = false,
  controlClassName = "bg-t-dark text-white hover:bg-t-accent",
}: CardScrollerProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  /* Measured per click rather than cached: the cards are sized in percentages,
     so the step changes with the viewport and at every breakpoint. */
  const stepPx = (): number => {
    const track = trackRef.current;
    if (!stepByCard || !track) return FALLBACK_STEP_PX;
    const first = track.firstElementChild;
    if (!first) return FALLBACK_STEP_PX;
    const gap = Number.parseFloat(window.getComputedStyle(track).columnGap);
    return first.getBoundingClientRect().width + (Number.isNaN(gap) ? 0 : gap);
  };

  const scrollForward = () => {
    trackRef.current?.scrollBy({ left: stepPx(), behavior: "smooth" });
  };

  const scrollBack = () => {
    trackRef.current?.scrollBy({ left: -stepPx(), behavior: "smooth" });
  };

  return (
    <div className="flex-1 min-w-0 relative">
      <div
        ref={trackRef}
        className={`flex ${gapClassName} overflow-x-auto scrollbar-hide pb-2`}
      >
        {children}
      </div>

      <button
        type="button"
        onClick={scrollBack}
        aria-label={ariaLabelBack}
        className={`${CONTROL_BASE} -left-4 ${controlClassName}`}
      >
        <ChevronLeft size={16} />
      </button>

      <button
        type="button"
        onClick={scrollForward}
        aria-label={ariaLabel}
        className={`${CONTROL_BASE} -right-4 ${controlClassName}`}
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
