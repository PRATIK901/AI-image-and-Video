import { z } from "zod";

// Rules for the sign-in form. Shared by the form (browser) and the server actions.

export const emailSchema = z
  .email("Please enter a valid email address, e.g. you@brand.com.")
  .trim()
  .toLowerCase()
  .max(254, "That email address is too long.");

export const otpSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Enter the 6-digit code from the email.");
