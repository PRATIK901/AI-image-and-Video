import { appHref } from "@config/app";
import { creditValidity } from "@config/pricing";
import { formatPrice, type Currency } from "@config/site";
import { EmailLayout } from "./layout";
import { emailUrl } from "./links";
import { CtaButton, Paragraph, Stats, Title, formatDay, formatNumber } from "./parts";

export type PlanActivatedProps = {
  workspaceName: string;
  planName: string;
  credits: number;
  /** ISO date the paid month ends */
  periodEnd: string;
  amountMinor: number;
  currency: Currency;
  /** the payment reference (UPI / bank / provider) */
  reference: string;
};

export function PlanActivatedEmail(props: PlanActivatedProps) {
  return (
    <EmailLayout
      preview={`${formatNumber(props.credits)} credits added. Paid until ${formatDay(props.periodEnd)}.`}
      reason={`a payment was recorded for ${props.workspaceName}`}
    >
      <Title>Your {props.planName} plan is active</Title>
      <Paragraph>
        Thank you! We received your payment and added this month&apos;s credits.
      </Paragraph>
      <Stats
        items={[
          { value: formatNumber(props.credits), label: "credits added" },
          { value: formatDay(props.periodEnd), label: "paid until" },
        ]}
      />
      <Paragraph muted>
        Paid: {formatPrice(props.amountMinor / 100, props.currency, 2)} · Reference:{" "}
        {props.reference}
        <br />
        Unused plan credits stay for {creditValidity.planRolloverMonths} more month after this one.
      </Paragraph>
      <CtaButton href={emailUrl(appHref("billing"))}>See your plan</CtaButton>
    </EmailLayout>
  );
}
