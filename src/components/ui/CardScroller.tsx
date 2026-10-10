"use client";

import { useRef } from "react";
import { ChevronRight } from "lucide-react";

interface CardScrollerProps {
  children: React.ReactNode;
  /** Accessible label for the scroll-forward control */
  ariaLabel: string;
  /** Tailwind gap utility between cards */
  gapClassName?: string;
}

/**
 * Horizontally scrollable card row shared by the Expeditions and Journal
 * sections. The forward control actually scrolls the row (previously a
 * decorative, non-functional button). Native swipe covers touch devices.
 *
 * `min-w-0` on the wrapper overrides a flex item's default `min-width: auto`,
 * which would otherwise size it to the full width of the card track — pushing
 * the row and the scroll control past the section instead of scrolling.
 */
export default function CardScroller({
  children,
  ariaLabel,
  gapClassName = "gap-4",
}: CardScrollerProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollForward = () => {
    trackRef.current?.scrollBy({ left: 320, behavior: "smooth" });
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
        onClick={scrollForward}
        aria-label={ariaLabel}
        className="absolute -right-4 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-t-dark items-center justify-center text-white hover:bg-t-accent transition-colors duration-200 shadow-md hidden lg:flex"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
