import { getImageProps } from "next/image";

/**
 * A `<video poster>` for a picture in /public, resized by Next.js's image optimizer (WebP, at most
 * `width` px wide). For players that show a poster themselves (VideoPlayer in the showcase);
 * muted previews (LazyVideo) show their poster as a lazy <Image> instead.
 *
 * A video's poster can't pick between sizes like an <img srcset>, so we ask for one size that is
 * sharp at 2× for a video shown up to `width / 2` CSS pixels wide.
 */
export function posterSrc(src: string, width: 384 | 640 | 828 = 384): string {
  // getImageProps' `src` is its 2× size: asking for half the width returns `width`.
  return getImageProps({ src, alt: "", width: width / 2, height: width / 2 }).props.src;
}
