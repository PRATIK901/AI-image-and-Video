import { z } from "zod";
import { productLimits } from "@config/products";
import { normalizeProductUrl } from "@/lib/product-url";

// Product forms: "Upload manually" (details) and the product editor (details + notes + photos).
// Used in the browser (messages next to fields) and again in the server actions.

const limits = productLimits;

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} can be up to ${max} characters.`)
    .transform((value) => value || null);

const price = z.union([z.string(), z.number(), z.null()]).transform((value, ctx) => {
  if (value === null || value === "") return null;
  const text = String(value).replace(/[,\s]/g, "");
  const number = Number(text);
  if (!/^\d+(\.\d{1,2})?$/.test(text) || number > 9_999_999_999) {
    ctx.addIssue({ code: "custom", message: "Enter a price like 1299 or 1299.50." });
    return z.NEVER;
  }
  return number;
});

const currency = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, "Pick a currency.");

/** Benefits / pain points: blank lines dropped; max 5, each max 150 characters. */
const notesList = (label: string) =>
  z
    .array(z.string())
    .transform((items) => items.map((item) => item.replace(/\s+/g, " ").trim()).filter(Boolean))
    .pipe(
      z
        .array(
          z
            .string()
            .max(
              limits.listItemLength,
              `Each ${label} can be up to ${limits.listItemLength} characters.`,
            ),
        )
        .max(limits.listItems, `Add up to ${limits.listItems} ${label}s.`),
    );

export const productDetailsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Give the product a name.")
    .max(limits.name, `The name can be up to ${limits.name} characters.`),
  brand: optionalText(limits.brand, "The brand"),
  description: optionalText(limits.description, "The description"),
  price,
  currency,
  /** The product page, if there is one ("" = none). */
  sourceUrl: z
    .string()
    .trim()
    .max(2000, "That link is too long.")
    .transform((value, ctx) => {
      if (!value) return null;
      const url = normalizeProductUrl(value);
      if (!url) {
        ctx.addIssue({ code: "custom", message: "Enter a link like yourstore.in/product." });
        return z.NEVER;
      }
      return url;
    }),
});

export const productSchema = productDetailsSchema.extend({
  benefits: notesList("benefit"),
  targetCustomer: optionalText(limits.targetCustomer, "Who it's for"),
  painPoints: notesList("pain point"),
  /** Photos to keep, in order (first = main photo). */
  imageIds: z
    .array(z.uuid())
    .max(limits.photos, `A product can have up to ${limits.photos} photos.`),
});

export type ProductDetailsInput = z.input<typeof productDetailsSchema>;
/** The details as form fields (all text), e.g. { price: "1299", currency: "INR" }. */
export type ProductDetailsForm = {
  name: string;
  brand: string;
  description: string;
  price: string;
  currency: string;
  sourceUrl: string;
};
/** The whole product editor as form fields. */
export type ProductForm = ProductDetailsForm & {
  benefits: string[];
  targetCustomer: string;
  painPoints: string[];
};
export type ProductDetails = z.output<typeof productDetailsSchema>;
export type ProductInput = z.input<typeof productSchema>;
export type ProductValues = z.output<typeof productSchema>;
export type ProductField = keyof ProductInput;

/** Field → first message, for showing next to the fields. */
export function productErrors(error: z.ZodError) {
  const errors: Partial<Record<ProductField, string>> = {};
  for (const issue of error.issues) {
    const field = issue.path[0] as ProductField | undefined;
    if (field && !errors[field]) errors[field] = issue.message;
  }
  return errors;
}
