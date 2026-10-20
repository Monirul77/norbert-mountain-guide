import Image from "next/image";

interface LogoIconProps {
  /** Alternative text, translated by the caller. Empty where decorative. */
  alt: string;
  /** Tailwind width utility; height follows the artwork's aspect ratio. */
  widthClass?: string;
}

/**
 * The Norb.Rocks brand lockup the client supplied: gold arc, peaks, wordmark
 * and strapline together, used as the section icon.
 *
 * Unlike Logo.tsx there is no day/night pair. The artwork is photographic and
 * carries its own dark ground, so it reads the same in both themes and there
 * is nothing to swap. Sized by width, because the wordmark inside it stops
 * being legible below roughly 180px.
 */
const SIZE = { w: 521, h: 346 };

export default function LogoIcon({ alt, widthClass = "w-[210px]" }: LogoIconProps) {
  return (
    <Image
      src="/images/icon-brand.png"
      alt={alt}
      width={SIZE.w}
      height={SIZE.h}
      className={`h-auto max-w-full ${widthClass}`}
    />
  );
}
