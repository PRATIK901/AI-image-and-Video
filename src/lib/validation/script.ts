import { z } from "zod";
import { toneIds } from "@config/brand-kit";
import { hookStyleIds } from "@config/hooks";
import { scriptLanguageIds, scriptLimits } from "@config/scripts";

// The create-ad wizard's script settings ("Write scripts") and "New hook" requests. Checked in the browser
// and again in the server actions (src/app/(dashboard)/app/create/actions.ts).

const optional = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} can be up to ${max} characters.`)
    .optional()
    .transform((value) => value || null);

export const scriptRequestSchema = z.object({
  productId: z.uuid("Pick a product."),
  /** Empty = the workspace's default brand kit (if any). */
  brandKitId: z
    .union([z.uuid(), z.literal(""), z.null()])
    .optional()
    .transform((value) => value || null),
  language: z.enum(scriptLanguageIds, "Pick a language."),
  tone: z.enum(toneIds, "Pick a tone."),
  duration: z.union([z.literal(15), z.literal(20), z.literal(30)], "Pick 15, 20 or 30 seconds."),
  hookStyles: z
    .array(z.enum(hookStyleIds))
    .min(1, "Pick at least one hook style.")
    .transform((styles) => [...new Set(styles)]),
  offer: optional(scriptLimits.offerChars, "The offer"),
  festival: optional(60, "The festival"),
});

export const hookRequestSchema = scriptRequestSchema.extend({
  style: z.enum(hookStyleIds),
  hooks: z.array(z.string().max(scriptLimits.hookChars)).max(8),
  body: z.string().max(scriptLimits.bodyChars, "The body is too long."),
  cta: z.string().max(scriptLimits.ctaChars, "The call to action is too long."),
});

export type ScriptRequestInput = z.input<typeof scriptRequestSchema>;
export type HookRequestInput = z.input<typeof hookRequestSchema>;
