import { z } from "zod";
import { captionFontIds, CTA_MAX_LENGTH, endCardStyleIds, toneIds } from "@config/brand-kit";

// Rules for the brand-kit editor. Shared by the form (browser) and the server action.
// Logos are saved separately, straight after each upload.

const color = (what: string) =>
  z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, `Use a colour code like #FF5A1F for the ${what} colour.`)
    .transform((value) => value.toUpperCase());

/** "glowlabs.in" → "https://glowlabs.in"; empty → null. */
const website = z
  .string()
  .trim()
  // 190 + "https://" stays within the database's 200
  .max(190, "Please keep the website under 190 characters.")
  .transform((value, ctx) => {
    if (!value) return null;
    const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;
    try {
      const url = new URL(withProtocol);
      if (!url.hostname.includes(".")) throw new Error("no domain");
      return url.href.replace(/\/$/, "");
    } catch {
      ctx.addIssue({ code: "custom", message: "Enter a website like glowlabs.in." });
      return z.NEVER;
    }
  });

/** "@glow.labs", "instagram.com/glow.labs/" → "glow.labs"; empty → null. */
const instagram = z
  .string()
  .trim()
  .transform((value, ctx) => {
    const handle = value
      .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "")
      .replace(/^@/, "")
      .replace(/\/.*$/, "");
    if (!handle) return null;
    if (!/^[A-Za-z0-9._]{1,30}$/.test(handle)) {
      ctx.addIssue({
        code: "custom",
        message: "Instagram handles use letters, numbers, . and _ (max 30).",
      });
      return z.NEVER;
    }
    return handle;
  });

export const brandKitSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Please name this brand kit.")
    .max(80, "Please keep the name under 80 characters."),
  primaryColor: color("main"),
  secondaryColor: color("second"),
  accentColor: color("accent"),
  font: z.enum(captionFontIds, "Please choose a caption font."),
  tone: z.enum(toneIds, "Please choose a tone of voice."),
  ctaText: z
    .string()
    .trim()
    .min(1, "Please enter the button text.")
    .max(CTA_MAX_LENGTH, `Please keep the button text under ${CTA_MAX_LENGTH} characters.`),
  endCardStyle: z.enum(endCardStyleIds, "Please choose an end-card style."),
  website,
  instagram,
});

/** What the form holds (website / Instagram as typed). */
export type BrandKitInput = z.input<typeof brandKitSchema>;
/** What gets saved (colours upper-case, website with https://, handle without @). */
export type BrandKitValues = z.output<typeof brandKitSchema>;
export type BrandKitField = keyof BrandKitInput;

/** Problems by field, for showing under each input. */
export function brandKitErrors(error: z.ZodError): Partial<Record<BrandKitField, string>> {
  const errors: Partial<Record<BrandKitField, string>> = {};
  for (const issue of error.issues) {
    const field = issue.path[0] as BrandKitField;
    errors[field] ??= issue.message;
  }
  return errors;
}
