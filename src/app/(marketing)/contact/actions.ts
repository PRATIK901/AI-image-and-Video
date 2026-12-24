"use server";

import { sendContactMessage, type ContactResult } from "@/server/contact";
import type { ContactInput } from "@/lib/validation/contact";

// The /contact form's server action. Every check (fields, limits, the hidden trap field)
// happens again in sendContactMessage(): never trust what the browser sends.
export async function submitContact(input: ContactInput, trap: string): Promise<ContactResult> {
  return sendContactMessage(input, trap);
}
