import { z } from "zod";
import { otpLength } from "@config/onboarding";

// Rules for the sign-in form. Shared by the form (browser) and the server actions.

export const emailSchema = z
  .email("Please enter a valid email address, e.g. you@brand.com.")
  .trim()
  .toLowerCase()
  .max(254, "That email address is too long.");

export const otpSchema = z
  .string()
  .trim()
  .regex(new RegExp(`^\\d{${otpLength}}$`), `Enter the ${otpLength}-digit code from the email.`);
