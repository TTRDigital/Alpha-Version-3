import Image, { type ImageProps } from "next/image";
import type { Img as ImgT } from "@/lib/types";
import { objectPosition } from "@/lib/sanity/image";
import { cropped } from "@/lib/photos";

type Props = Omit<ImageProps, "src" | "alt" | "width" | "height"> & {
  image: ImgT;
  /** Fill the parent (parent needs position: relative and a size). */
  fill?: boolean;
};

/** next/image wrapper that accepts a local or Sanity image. */
/** Default quality 75 (Next.js default): PageSpeed flags 85 as under-compressed; the banners use 65 and say so. */
export function Img({ image: given, fill, className, style, sizes, quality = 75, ...rest }: Props) {
  const c = cropped(given.src);
  const image = c ? { ...given, ...c } : given;
  const pos = objectPosition(image);
  const alt = image.alt || "";
  const common = {
    src: image.src,
    className,
    quality,
    sizes: sizes ?? (fill ? "100vw" : undefined),
    style: pos ? { ...style, objectPosition: pos } : style,
    ...rest,
  };
  if (fill) return <Image {...common} alt={alt} fill />;
  return <Image {...common} alt={alt} width={image.width ?? 1600} height={image.height ?? 1067} />;
}
