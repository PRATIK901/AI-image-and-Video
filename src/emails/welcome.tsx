import { appHref, createAdHref } from "@config/app";
import { creditValidity, freeTrial } from "@config/pricing";
import { siteConfig } from "@config/site";
import { EmailLayout } from "./layout";
import { emailUrl } from "./links";
import { CtaButton, Paragraph, Stats, Title, formatNumber } from "./parts";

export type WelcomeProps = {
  firstName: string | null;
  workspaceName: string;
  /** false when the free trial wasn't given (one per person / a few per network a day) */
  trialGranted: boolean;
};

export function WelcomeEmail({ firstName, workspaceName, trialGranted }: WelcomeProps) {
  return (
    <EmailLayout
      preview={
        trialGranted
          ? `Your ${freeTrial.ads} free ads are waiting. Paste a product link to make the first one.`
          : `Your workspace ${workspaceName} is ready.`
      }
      reason={`you created a ${siteConfig.name} account`}
    >
      <Title>Welcome{firstName ? `, ${firstName}` : ""}!</Title>
      <Paragraph>
        {workspaceName} is ready. Paste a product link or upload photos, pick an AI presenter and a
        hook, and get ready-to-run vertical video ads in English, Hindi or Hinglish.
      </Paragraph>
      {trialGranted ? (
        <>
          <Stats
            items={[
              { value: String(freeTrial.ads), label: "free ads to try" },
              { value: formatNumber(freeTrial.credits), label: "trial credits" },
              { value: `${creditValidity.trialDays} days`, label: "to use them" },
            ]}
          />
          <Paragraph muted>
            Trial ads are {freeTrial.tier} quality{freeTrial.watermarked ? " with a watermark" : ""}
            . No card needed.
          </Paragraph>
        </>
      ) : (
        <Paragraph muted>
          Free trial credits are given once per person. Add credits on the billing page whenever
          you&apos;re ready.
        </Paragraph>
      )}
      <CtaButton href={emailUrl(createAdHref({}))}>Make your first ad</CtaButton>
      <Paragraph muted>
        Not sure where to start? Pick a ready-made recipe on the{" "}
        <a href={emailUrl(appHref("templates"))} style={{ color: "inherit" }}>
          templates page
        </a>
        .
      </Paragraph>
    </EmailLayout>
  );
}
