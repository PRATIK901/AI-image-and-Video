import Image from "next/image";
import { tones, type CaptionFontId, type EndCardStyleId, type ToneId } from "@config/brand-kit";
import { sampleAds } from "@config/samples";
import { captionFontClass } from "@/components/brand-kit/caption-fonts";
import { captionHighlight, displayWebsite, endCardLook, type BrandColors } from "@/lib/brand-kit";
import { cn } from "@/lib/utils";

// Live preview of a brand kit: two phones, one showing a caption over a sample ad, one showing
// the end card. Brand colours are user data, so they are applied with inline styles.
// Sizes use container units (cqw), so everything scales with the phone.

export type PreviewSettings = {
  name: string;
  colors: BrandColors;
  font: CaptionFontId;
  tone: ToneId;
  ctaText: string;
  endCardStyle: EndCardStyleId;
  /** As saved / typed; shown without https:// */
  website: string | null;
  instagram: string | null;
  logos: { light: string | null; dark: string | null };
};

const backdrop = sampleAds[0];

function Phone({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <figure className="flex min-w-0 flex-col items-center gap-2">
      <div className="@container relative aspect-[9/16] w-full overflow-hidden rounded-[1.6rem] border-[5px] border-surface-elevated bg-black shadow-[0_20px_60px_-20px_var(--brand-violet)] ring-1 ring-border-strong">
        <span
          aria-hidden
          className="absolute top-[2.5cqw] left-1/2 z-10 h-[3cqw] w-[24cqw] -translate-x-1/2 rounded-full bg-black/80"
        />
        {children}
      </div>
      <figcaption className="text-xs text-muted-foreground">{label}</figcaption>
    </figure>
  );
}

export function BrandKitPreview({ settings }: { settings: PreviewSettings }) {
  const { colors, font } = settings;
  const sample = tones.find((tone) => tone.id === settings.tone)?.sample ?? tones[0].sample;
  const highlight = captionHighlight(colors.accent);
  const look = endCardLook(settings.endCardStyle, colors);
  const logo =
    look.logo === "dark"
      ? (settings.logos.dark ?? settings.logos.light)
      : (settings.logos.light ?? settings.logos.dark);
  const website = settings.website ? displayWebsite(settings.website) : null;
  const instagram = settings.instagram?.replace(/^@/, "") || null;

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4">
      <Phone label="Caption">
        {/* Sample ad frame behind the caption (a placeholder for the user's own video). */}
        <Image
          src={backdrop.poster}
          alt=""
          fill
          sizes="(min-width: 1024px) 220px, 45vw"
          className="object-cover"
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10" />
        <p
          className={cn(
            captionFontClass[font],
            "absolute inset-x-[7cqw] bottom-[24%] text-center text-[length:8cqw] leading-[1.25] text-white [text-shadow:0_2px_8px_rgb(0_0_0/0.7)]",
          )}
        >
          {sample.text}{" "}
          <span
            className="inline-block rounded-[2cqw] px-[2cqw] [text-shadow:none]"
            style={{ backgroundColor: highlight.background, color: highlight.ink }}
          >
            {sample.highlight}
          </span>
        </p>
      </Phone>

      <Phone label="End card">
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-[6cqw] px-[8cqw] text-center"
          style={{ background: look.background, color: look.ink }}
        >
          {logo ? (
            // The user's logo from R2, any shape: shown at its own proportions, at most this big.
            <Image
              src={logo}
              alt={`${settings.name} logo`}
              width={256}
              height={256}
              className="h-auto max-h-[26cqw] w-auto max-w-[64cqw] object-contain"
            />
          ) : (
            <p className={cn(captionFontClass[font], "text-[length:10cqw] leading-tight")}>
              {settings.name}
            </p>
          )}
          <span
            className={cn(
              captionFontClass[font],
              "max-w-full rounded-full px-[7cqw] py-[3cqw] text-[length:6.5cqw] leading-tight break-words",
            )}
            style={{ backgroundColor: look.buttonBackground, color: look.buttonInk }}
          >
            {settings.ctaText || " "}
          </span>
          {(website || instagram) && (
            <div className="space-y-[1cqw] text-[length:5cqw] leading-snug opacity-85">
              {website && <p className="break-all">{website}</p>}
              {instagram && <p className="break-all">@{instagram}</p>}
            </div>
          )}
        </div>
      </Phone>
    </div>
  );
}
