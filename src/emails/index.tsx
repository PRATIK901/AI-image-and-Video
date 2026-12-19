import { z } from "zod";
import type { EmailCategory } from "@config/emails";
import { siteConfig } from "@config/site";
import { AdFailedEmail } from "./ad-failed";
import { AdReadyEmail } from "./ad-ready";
import type { EmailExtras } from "./layout";
import { LowCreditsEmail } from "./low-credits";
import { MonthlySummaryEmail } from "./monthly-summary";
import { PlanActivatedEmail } from "./plan-activated";
import { formatNumber } from "./parts";
import { WelcomeEmail } from "./welcome";

// Every email template: its props (checked with zod, because they are stored as JSON in
// email_outbox and read back when sending), category (can people switch it off?), subject and
// React Email component. Add a template here, in samples.ts (preview + tests) and send it only
// with queueEmail() (src/server/email-queue.ts).

const isoDate = z.iso.datetime({ offset: true });

const schemas = {
  welcome: z.object({
    firstName: z.string().max(80).nullable(),
    workspaceName: z.string().min(1).max(120),
    trialGranted: z.boolean(),
  }),
  "ad-ready": z.object({
    adId: z.uuid(),
    adName: z.string().min(1).max(120),
    productName: z.string().max(200).nullable(),
    readyCount: z.number().int().min(1),
    formats: z.array(z.string().max(10)).min(1).max(5),
    thumbnailUrl: z.url().nullable(),
  }),
  "ad-failed": z.object({
    adId: z.uuid(),
    adName: z.string().min(1).max(120),
    failedCount: z.number().int().min(1),
    readyCount: z.number().int().min(0),
    creditsRefunded: z.number().int().min(0),
  }),
  "low-credits": z.object({
    workspaceName: z.string().min(1).max(120),
    balance: z.number().int(),
  }),
  "plan-activated": z.object({
    workspaceName: z.string().min(1).max(120),
    planName: z.string().min(1).max(60),
    credits: z.number().int().min(1),
    periodEnd: isoDate,
    amountMinor: z.number().int().min(0),
    currency: z.enum(["INR", "USD"]),
    reference: z.string().min(1).max(120),
  }),
  "monthly-summary": z.object({
    workspaceName: z.string().min(1).max(120),
    month: z.string().min(3).max(30),
    adsReady: z.number().int().min(0),
    imagesReady: z.number().int().min(0),
    creditsUsed: z.number().int().min(0),
    balance: z.number().int(),
    planName: z.string().max(60).nullable(),
    nextExpiry: z.object({ credits: z.number().int().min(1), date: isoDate }).nullable(),
  }),
};

export type EmailTemplateId = keyof typeof schemas;
export type EmailProps<T extends EmailTemplateId> = z.output<(typeof schemas)[T]>;

type Template<T extends EmailTemplateId> = {
  label: string;
  category: EmailCategory;
  schema: (typeof schemas)[T];
  subject: (props: EmailProps<T>) => string;
  render: (props: EmailProps<T> & EmailExtras) => React.ReactElement;
};

export const emailTemplates: { [T in EmailTemplateId]: Template<T> } = {
  welcome: {
    label: "Welcome",
    category: "account",
    schema: schemas.welcome,
    subject: (props) =>
      props.trialGranted
        ? `Welcome to ${siteConfig.name} — your free ads are waiting`
        : `Welcome to ${siteConfig.name}`,
    render: (props) => <WelcomeEmail {...props} />,
  },
  "ad-ready": {
    label: "Ad ready",
    category: "ad_updates",
    schema: schemas["ad-ready"],
    subject: (props) => `Your ad “${props.adName}” is ready`,
    render: (props) => <AdReadyEmail {...props} />,
  },
  "ad-failed": {
    label: "Ad failed",
    category: "ad_updates",
    schema: schemas["ad-failed"],
    subject: (props) =>
      props.creditsRefunded > 0
        ? `“${props.adName}” needs a retry — ${formatNumber(props.creditsRefunded)} credits refunded`
        : `“${props.adName}” needs a retry`,
    render: (props) => <AdFailedEmail {...props} />,
  },
  "low-credits": {
    label: "Low credits",
    category: "credit_alerts",
    schema: schemas["low-credits"],
    subject: (props) =>
      props.balance <= 0
        ? `${props.workspaceName} is out of credits`
        : `Only ${formatNumber(props.balance)} credits left`,
    render: (props) => <LowCreditsEmail {...props} />,
  },
  "plan-activated": {
    label: "Plan activated",
    category: "account",
    schema: schemas["plan-activated"],
    subject: (props) => `Your ${props.planName} plan is active`,
    render: (props) => <PlanActivatedEmail {...props} />,
  },
  "monthly-summary": {
    label: "Monthly summary",
    category: "monthly_summary",
    schema: schemas["monthly-summary"],
    subject: (props) => `Your ${props.month} in ads`,
    render: (props) => <MonthlySummaryEmail {...props} />,
  },
};

export const emailTemplateIds = Object.keys(emailTemplates) as EmailTemplateId[];

export const isEmailTemplateId = (value: string): value is EmailTemplateId =>
  Object.hasOwn(emailTemplates, value);

/**
 * Checks stored props and builds the subject and React element of a template.
 * Returns null when the props don't fit (e.g. an old row after a template changed).
 */
export function buildEmail(template: string, props: unknown, extras: EmailExtras = {}) {
  if (!isEmailTemplateId(template)) return null;
  return buildTyped(template, props, extras);
}

function buildTyped<T extends EmailTemplateId>(template: T, props: unknown, extras: EmailExtras) {
  const entry = emailTemplates[template] as Template<T>;
  const parsed = entry.schema.safeParse(props);
  if (!parsed.success) return null;
  const data = parsed.data as EmailProps<T>;
  return {
    category: entry.category,
    subject: entry.subject(data),
    element: entry.render({ ...data, ...extras }),
  };
}
