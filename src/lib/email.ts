import "server-only";

// Resend, for transactional email (welcome, "your ad is ready", receipts).
// Env: RESEND_API_KEY (serverEnv).
//
// TODO (email prompt): run `npm install resend`, verify a sending domain in Resend,
// then implement sendEmail with new Resend(serverEnv.RESEND_API_KEY).emails.send(...).
// The "from" address will use siteConfig.supportEmail's domain.

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  /** Plain-text version for email apps that don't show HTML. */
  text?: string;
};

/** Sends one email and returns Resend's message id. */
export const sendEmail: (message: EmailMessage) => Promise<{ id: string }> = async () => {
  throw new Error("Not set up yet: src/lib/email.ts sendEmail (see the TODO in that file).");
};
