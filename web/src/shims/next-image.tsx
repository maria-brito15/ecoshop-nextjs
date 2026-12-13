// Stand-in for next/image in the Astro islands (spec 017): a plain <img>, without
// Next's optimization (accepted in ADR-0024).
import type { CSSProperties, ImgHTMLAttributes } from "react";

export interface ImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> {
  src: string | { src: string };
  fill?: boolean;
  priority?: boolean;
  quality?: number;
  unoptimized?: boolean;
  placeholder?: string;
  blurDataURL?: string;
}

const FILL: CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%" };

export default function Image({
  src,
  fill,
  priority,
  quality: _q,
  unoptimized: _u,
  placeholder: _ph,
  blurDataURL: _b,
  style,
  alt = "",
  ...rest
}: ImageProps) {
  return (
    <img
      src={typeof src === "string" ? src : src.src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      style={fill ? { ...FILL, ...style } : style}
      {...rest}
    />
  );
}
