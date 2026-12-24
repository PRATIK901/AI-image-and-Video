import { e2e } from "./env";
import { waitFor } from "./db";

type MailList = { messages?: { ID: string; Created: string }[] };

/** The 6-digit sign-in code in the newest email to `email` sent after `since` (Mailpit API). */
export async function signInCode(email: string, since: Date): Promise<string> {
  return waitFor(
    `the sign-in email to ${email}`,
    async () => {
      const query = encodeURIComponent(`to:"${email}"`);
      const list = (await (
        await fetch(`${e2e.mailUrl}/api/v1/search?query=${query}`)
      ).json()) as MailList;
      const newest = list.messages?.find((message) => new Date(message.Created) >= since);
      if (!newest) return null;
      const message = (await (
        await fetch(`${e2e.mailUrl}/api/v1/message/${newest.ID}`)
      ).json()) as {
        Text?: string;
        HTML?: string;
      };
      return /\b(\d{6})\b/.exec(`${message.Text ?? ""} ${message.HTML ?? ""}`)?.[1] ?? null;
    },
    30_000,
  );
}
