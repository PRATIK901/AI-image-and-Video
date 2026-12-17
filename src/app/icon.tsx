import { ImageResponse } from "next/og";
import { BrandMark } from "@/lib/brand-mark";

// Browser-tab icon and the logo search engines use (Organization JSON-LD) — generated at build.
export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(<BrandMark size={size.width} />, size);
}
