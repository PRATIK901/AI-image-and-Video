import { z } from "zod";
import { categories, countries, jobRoles } from "@config/onboarding";

// Rules for the 3 onboarding steps. Shared by the form (browser) and the server action.

const ids = <T extends readonly { id: string }[]>(items: T) =>
  items.map((item) => item.id) as [T[number]["id"], ...T[number]["id"][]];

export const onboardingSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Please enter your name.")
    .max(80, "Please keep your name under 80 characters."),
  brandName: z
    .string()
    .trim()
    .min(2, "Please enter your brand or company name.")
    .max(80, "Please keep the name under 80 characters."),
  jobRole: z.enum(ids(jobRoles), "Please choose what describes you best."),
  country: z.enum(
    countries.map((country) => country.code) as [string, ...string[]],
    "Please choose your country.",
  ),
  category: z.enum(ids(categories), "Please choose your main category."),
  acceptAiContent: z.literal(true, "Please accept the AI-content declaration to continue."),
  acceptAcceptableUse: z.literal(true, "Please accept the Acceptable Use Policy to continue."),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
export type OnboardingField = keyof OnboardingInput;

/** Which fields each step asks for (step 1, 2, 3). */
export const onboardingStepFields: OnboardingField[][] = [
  ["fullName", "brandName", "jobRole"],
  ["country", "category"],
  ["acceptAiContent", "acceptAcceptableUse"],
];
