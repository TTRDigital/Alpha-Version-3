"use client";
import Image, { type ImageProps } from "next/image";
import type { Img as ImgT } from "@/lib/types";
import { objectPosition } from "@/lib/sanity/image";
import { cropped } from "@/lib/photos";
import { overrideAlt } from "@/lib/seo-overrides";
import { useSwap } from "@/components/ui/PhotoSwaps";

type Props = Omit<ImageProps, "src" | "alt" | "width" | "height"> & {
  image: ImgT;
  /** Fill the parent (parent needs position: relative and a size). */
  fill?: boolean;
};

/** next/image wrapper that accepts a local or Sanity image. */
/** Default quality 75 (Next.js default): PageSpeed flags 85 as under-compressed; the banners use 65 and say so. */
export function Img({ image: original, fill, className, style, sizes, quality = 75, ...rest }: Props) {
  // A photo the client swapped on this page (TTR-6111; components/ui/PhotoSwaps.tsx): the new picture at the same place, its own size; the alt text stays
  // the built-in photo's unless the swap has its own.
  const swap = useSwap(original.src);
  const given = swap ? { ...original, src: swap.image.src, width: swap.image.width ?? original.width, height: swap.image.height ?? original.height, alt: swap.image.alt || original.alt, hotspot: swap.image.hotspot ?? null } : original;
  const c = swap ? null : cropped(given.src);
  const image = c ? { ...given, ...c } : given;
  const pos = objectPosition(image);
  // A picture's own alt text always stays; one with none takes the alt text TTR OS keeps for it in seo/overrides.json, if any.
  const alt = image.alt || overrideAlt(original.src) || (c ? overrideAlt(image.src) : "");
  const common = {
    src: image.src,
    className,
    quality,
    sizes: sizes ?? (fill ? "100vw" : undefined),
    style: pos ? { ...style, objectPosition: pos } : style,
    ...rest,
    ...(swap?.key ? { "data-ttr-field": `swaps[_key=="${swap.key}"].image` } : {}),   // a page photo set in code (lib/page-photos.ts) has no Sanity place
  };
  if (fill) return <Image {...common} alt={alt} fill />;
  return <Image {...common} alt={alt} width={image.width ?? 1600} height={image.height ?? 1067} />;
}
