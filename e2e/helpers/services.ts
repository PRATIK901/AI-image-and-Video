import { e2e } from "./env";

/** The product on the fake shop page (e2e/fake-services.ts). */
export const FAKE_PRODUCT = {
  name: "Glow Test Serum",
  url: "https://shop.example.com/products/glow-serum",
};

/** The next fal job whose model id contains `endpoint` fails (once). */
export async function failNextFalJob(endpoint: string) {
  const response = await fetch(`${e2e.fakeServices}/__control/fail`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ endpoint }),
  });
  if (!response.ok) throw new Error("The fake services didn't take the failure.");
}

type FakeState = {
  falJobs: { id: string; endpoint: string; failed: boolean }[];
  webhooks: { requestId: string; endpoint: string; status: number }[];
  textCalls: string[];
  /** How many emails were "sent" through the fake Resend. */
  emails: number;
};

export async function fakeState(): Promise<FakeState> {
  const response = await fetch(`${e2e.fakeServices}/__control/state`);
  return (await response.json()) as FakeState;
}

/** Puts a file into the fake R2 (like the render worker's upload). */
export async function putFile(key: string, body: Buffer, contentType: string) {
  const response = await fetch(`${e2e.fakeServices}/r2/${e2e.bucket}/${key}`, {
    method: "PUT",
    headers: { "content-type": contentType },
    body: new Uint8Array(body),
  });
  if (!response.ok) throw new Error(`Couldn't store ${key} in the fake R2.`);
}
