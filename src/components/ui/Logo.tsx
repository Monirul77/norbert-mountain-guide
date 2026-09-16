import Image from "next/image";

interface LogoProps {
  /** Tailwind height utility; width follows the artwork's aspect ratio. */
  heightClass?: string;
  /** Preload the mark — set on the navbar, which renders above the fold. */
  preload?: boolean;
}

/**
 * Intrinsic sizes of the trimmed artwork. Both files are cropped to their
 * content, so an equal CSS height renders the two marks at equal visual size.
 */
const DAY = { w: 1375, h: 609 };
const NIGHT = { w: 1222, h: 547 };

/**
 * Brand mark. Both variants are rendered and swapped with CSS rather than by
 * reading the theme in JS: the theme class is applied on the client after
 * hydration, so a JS swap would flash the wrong logo on first paint.
 */
export default function Logo({ heightClass = "h-16", preload = false }: LogoProps) {
  return (
    <>
      <Image
        src="/images/logo-day.png"
        alt="Norb.Rocks — Ski &amp; Mountaineering Guide"
        width={DAY.w}
        height={DAY.h}
        preload={preload}
        className={`logo-day w-auto ${heightClass}`}
      />
      <Image
        src="/images/logo-night.png"
        alt="Norb.Rocks — Ski &amp; Mountaineering Guide"
        width={NIGHT.w}
        height={NIGHT.h}
        preload={preload}
        aria-hidden="true"
        className={`logo-night w-auto ${heightClass}`}
      />
    </>
  );
}
