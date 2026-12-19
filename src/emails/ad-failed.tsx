import { adHref } from "@config/app";
import { EmailLayout, type EmailExtras } from "./layout";
import { emailUrl } from "./links";
import { CtaButton, Note, Paragraph, Title, formatNumber } from "./parts";

export type AdFailedProps = {
  adId: string;
  adName: string;
  /** versions that need a retry */
  failedCount: number;
  /** versions that did finish */
  readyCount: number;
  /** credits given back for the parts that failed (0 = nothing was charged for them) */
  creditsRefunded: number;
};

export function AdFailedEmail(props: AdFailedProps & EmailExtras) {
  const failed = props.failedCount === 1 ? "1 version" : `${props.failedCount} versions`;
  return (
    <EmailLayout
      preview={
        props.creditsRefunded > 0
          ? `${formatNumber(props.creditsRefunded)} credits are back in your balance. Press Retry to make it again.`
          : "Press Retry to make it again."
      }
      reason="you made this ad"
      unsubscribeUrl={props.unsubscribeUrl}
    >
      <Title>Part of your ad didn&apos;t work</Title>
      <Paragraph>
        Something went wrong while making <strong>{props.adName}</strong>: {failed} could not be
        finished.
        {props.readyCount > 0 &&
          ` ${props.readyCount === 1 ? "1 other version is" : `${props.readyCount} other versions are`} ready to download.`}
      </Paragraph>
      {props.creditsRefunded > 0 && (
        <Note tone="success">
          We refunded <strong>{formatNumber(props.creditsRefunded)} credits</strong> for the parts
          that failed. They&apos;re already back in your balance.
        </Note>
      )}
      <CtaButton href={emailUrl(adHref(props.adId))}>Open the ad and retry</CtaButton>
      <Paragraph muted>
        Retry makes only the failed parts again. If it keeps failing, reply to this email and
        we&apos;ll look into it.
      </Paragraph>
    </EmailLayout>
  );
}
