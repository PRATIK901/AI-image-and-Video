import { z } from "zod";
import { contactContent } from "@config/company";

// Rules for the contact form. Shared by the form (browser) and the server code that saves and
// emails it (src/server/contact.ts), so both always check the same things.
export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your name.")
    .max(80, "Please keep your name under 80 characters."),
  email: z.email("Please enter a valid email address, e.g. you@brand.com."),
  company: z.string().trim().max(100, "Please keep this under 100 characters."),
  topic: z.enum(contactContent.topics, "Please choose a topic."),
  message: z
    .string()
    .trim()
    .min(20, "Please write at least 20 characters so we can help.")
    .max(2000, "Please keep your message under 2,000 characters."),
});

export type ContactInput = z.infer<typeof contactSchema>;
