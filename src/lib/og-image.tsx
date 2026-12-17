import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { siteConfig } from "@config/site";
import { BrandMark, brandColors, brandGradient } from "@/lib/brand-mark";

// Branded share image (OpenGraph / Twitter) for links posted on WhatsApp, LinkedIn, X, Slack…
// Used by every opengraph-image.tsx / twitter-image.tsx file.
//
// Colours: see src/lib/brand-mark.tsx.
const colors = brandColors;
const gradient = brandGradient;

export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

// Fonts are read once and reused (see src/assets/fonts/README.md).
const fontsPromise = Promise.all([
  readFile(join(process.cwd(), "src/assets/fonts/SpaceGrotesk-Bold.ttf")),
  readFile(join(process.cwd(), "src/assets/fonts/Inter-Medium.ttf")),
]);

type OgImageOptions = {
  /** Small label above the title, e.g. "Use case" or "Blog". */
  eyebrow: string;
  title: string;
  subtitle?: string;
};

export async function renderOgImage({ eyebrow, title, subtitle }: OgImageOptions) {
  const [heading, body] = await fontsPromise;
  // Long titles get a smaller font so they fit in 3 lines.
  const titleSize = title.length > 60 ? 60 : title.length > 36 ? 70 : 82;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        background: colors.background,
        color: colors.foreground,
        fontFamily: "Inter",
        padding: "64px 72px",
      }}
    >
      {/* Soft gradient glows */}
      <div
        style={{
          position: "absolute",
          top: -220,
          right: -160,
          width: 720,
          height: 720,
          borderRadius: 9999,
          background: `radial-gradient(circle, ${colors.violet}55 0%, transparent 65%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: -280,
          left: 240,
          width: 760,
          height: 760,
          borderRadius: 9999,
          background: `radial-gradient(circle, ${colors.cyan}30 0%, transparent 65%)`,
        }}
      />

      <div style={{ display: "flex", flexDirection: "column", flex: 1, position: "relative" }}>
        {/* Logo: gradient tile with a play icon + brand name */}
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 56, height: 56, display: "flex" }}>
            <BrandMark size={56} />
          </div>
          <div style={{ fontFamily: "Space Grotesk", fontSize: 36 }}>{siteConfig.name}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", maxWidth: 820 }}>
          <div
            style={{
              fontSize: 24,
              letterSpacing: 3,
              textTransform: "uppercase",
              color: colors.violet,
            }}
          >
            {eyebrow}
          </div>
          <div
            style={{
              fontFamily: "Space Grotesk",
              fontSize: titleSize,
              lineHeight: 1.05,
              letterSpacing: -1.5,
              marginTop: 18,
            }}
          >
            {title}
          </div>
          {subtitle && (
            <div style={{ fontSize: 28, lineHeight: 1.4, color: colors.muted, marginTop: 24 }}>
              {subtitle}
            </div>
          )}
        </div>

        {/* Bottom bar: languages + site address */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: 40,
            fontSize: 22,
            color: colors.muted,
          }}
        >
          <div style={{ display: "flex", gap: 12 }}>
            {["English", "Hindi", "Hinglish"].map((language) => (
              <div
                key={language}
                style={{
                  padding: "8px 18px",
                  borderRadius: 9999,
                  border: "1px solid rgba(255,255,255,0.14)",
                  background: colors.surface,
                  color: colors.foreground,
                }}
              >
                {language}
              </div>
            ))}
          </div>
          <div>{new URL(siteConfig.url).host}</div>
        </div>
      </div>

      {/* Gradient accent bar on the right edge */}
      <div
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          width: 10,
          height: "100%",
          background: gradient,
        }}
      />
    </div>,
    {
      ...ogSize,
      fonts: [
        { name: "Space Grotesk", data: heading, weight: 700, style: "normal" },
        { name: "Inter", data: body, weight: 500, style: "normal" },
      ],
    },
  );
}
