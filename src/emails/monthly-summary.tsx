import { appHref, createAdHref } from "@config/app";
import { EmailLayout, type EmailExtras } from "./layout";
import { emailUrl } from "./links";
import { CtaButton, Paragraph, Stats, Title, formatDay, formatNumber } from "./parts";

export type MonthlySummaryProps = {
  workspaceName: string;
  /** e.g. "November 2026" */
  month: string;
  adsReady: number;
  imagesReady: number;
  creditsUsed: number;
  balance: number;
  planName: string | null;
  /** the next credits to expire, if any */
  nextExpiry: { credits: number; date: string } | null;
};

export function MonthlySummaryEmail(props: MonthlySummaryProps & EmailExtras) {
  return (
    <EmailLayout
      preview={`${props.adsReady} ads, ${props.imagesReady} images and ${formatNumber(props.creditsUsed)} credits used in ${props.month}.`}
      reason={`you're a member of ${props.workspaceName} and monthly summaries are on`}
      unsubscribeUrl={props.unsubscribeUrl}
    >
      <Title>Your {props.month} in ads</Title>
      <Paragraph>Here&apos;s what {props.workspaceName} made last month.</Paragraph>
      <Stats
        items={[
          { value: formatNumber(props.adsReady), label: "video ads finished" },
          { value: formatNumber(props.imagesReady), label: "images and clips" },
          { value: formatNumber(props.creditsUsed), label: "credits used" },
        ]}
      />
      <Paragraph>
        Balance now: <strong>{formatNumber(props.balance)} credits</strong>
        {props.planName ? ` · ${props.planName} plan` : " · Free trial"}.
        {props.nextExpiry &&
          ` ${formatNumber(props.nextExpiry.credits)} of them expire on ${formatDay(props.nextExpiry.date)}.`}
      </Paragraph>
      <CtaButton href={emailUrl(createAdHref({}))}>Make this month&apos;s ads</CtaButton>
      <Paragraph muted>
        Full credit history:{" "}
        <a href={emailUrl(appHref("billing"))} style={{ color: "inherit" }}>
          billing page
        </a>
        .
      </Paragraph>
    </EmailLayout>
  );
}
