import { render } from "react-email";
import { describe, expect, it } from "vitest";
import { freeTrial } from "@config/pricing";
import { siteConfig } from "@config/site";
import { buildEmail, emailTemplateIds, emailTemplates } from "./index";
import { emailSamples } from "./samples";
import { emailColors } from "./theme";

// Every template renders with its sample, in the dark look, with a plain-text version.

async function renderSample(template: string, props: unknown, unsubscribeUrl?: string) {
  const email = buildEmail(template, props, { unsubscribeUrl });
  if (!email) throw new Error(`${template} didn't build`);
  return {
    ...email,
    html: await render(email.element),
    text: await render(email.element, { plainText: true }),
  };
}

describe("email templates", () => {
  it.each(emailTemplateIds)("%s renders its sample (HTML + text, dark, branded)", async (id) => {
    const email = await renderSample(id, emailSamples[id]);
    expect(email.subject.length).toBeGreaterThan(5);
    expect(email.html).toContain(emailColors.background);
    expect(email.html).toContain('name="color-scheme" content="dark"');
    expect(email.html).toContain(siteConfig.name);
    expect(email.html).not.toMatch(/undefined|NaN|\[object Object\]/);
    expect(email.text.length).toBeGreaterThan(50);
    expect(email.text).not.toContain("<");
  });

  it("refuses unknown templates and props that don't fit", () => {
    expect(buildEmail("nope", {})).toBeNull();
    expect(buildEmail("ad-ready", { ...emailSamples["ad-ready"], adId: "x" })).toBeNull();
    expect(buildEmail("low-credits", { workspaceName: "", balance: 1 })).toBeNull();
  });

  it("shows the unsubscribe link only when the sender adds one", async () => {
    const withLink = await renderSample(
      "low-credits",
      emailSamples["low-credits"],
      "https://x.test/u",
    );
    expect(withLink.html).toContain("https://x.test/u");
    expect(withLink.html).toContain("Unsubscribe");
    const without = await renderSample("low-credits", emailSamples["low-credits"]);
    expect(without.html).not.toContain("Unsubscribe");
  });

  it("only account emails can't be switched off", () => {
    expect(emailTemplates.welcome.category).toBe("account");
    expect(emailTemplates["plan-activated"].category).toBe("account");
    expect(emailTemplates["ad-ready"].category).toBe("ad_updates");
    expect(emailTemplates["ad-failed"].category).toBe("ad_updates");
    expect(emailTemplates["low-credits"].category).toBe("credit_alerts");
    expect(emailTemplates["monthly-summary"].category).toBe("monthly_summary");
  });

  it("welcome: the free ads only when the trial was given", async () => {
    const trial = await renderSample("welcome", emailSamples.welcome);
    expect(trial.text).toContain(`${freeTrial.ads}`);
    expect(trial.text).toContain("free ads to try");
    expect(trial.subject).toMatch(/free ads/);
    const none = await renderSample("welcome", { ...emailSamples.welcome, trialGranted: false });
    expect(none.text).not.toContain("free ads to try");
    expect(none.subject).not.toMatch(/free ads/);
  });

  it("ad ready: poster and link to the ad", async () => {
    const props = { ...emailSamples["ad-ready"], thumbnailUrl: "https://cdn.test/poster.jpg" };
    const email = await renderSample("ad-ready", props);
    expect(email.html).toContain("https://cdn.test/poster.jpg");
    expect(email.html).toContain(`/app/ads/${props.adId}`);
    expect(email.text).toContain("3 versions");
  });

  it("ad failed: mentions a refund only when credits came back", async () => {
    const refunded = await renderSample("ad-failed", emailSamples["ad-failed"]);
    expect(refunded.subject).toContain("50 credits refunded");
    expect(refunded.text).toContain("refunded");
    const none = await renderSample("ad-failed", {
      ...emailSamples["ad-failed"],
      creditsRefunded: 0,
    });
    expect(none.subject).not.toContain("refunded");
    expect(none.text).not.toContain("refunded");
  });

  it("plan activated and monthly summary show the numbers", async () => {
    const plan = await renderSample("plan-activated", emailSamples["plan-activated"]);
    expect(plan.text).toContain("5,500");
    expect(plan.text).toContain("₹4,999");
    expect(plan.text).toContain("UTR412345678901");
    const summary = await renderSample("monthly-summary", emailSamples["monthly-summary"]);
    expect(summary.subject).toBe("Your November 2026 in ads");
    expect(summary.text).toContain("3,100");
    expect(summary.text).toContain("900 of them expire");
  });
});
