import { appHref } from "@config/app";
import { creditCosts } from "@config/pricing";
import { EmailLayout, type EmailExtras } from "./layout";
import { emailUrl } from "./links";
import { CtaButton, Note, Paragraph, Title, formatNumber } from "./parts";

export type LowCreditsProps = {
  workspaceName: string;
  balance: number;
};

export function LowCreditsEmail({
  workspaceName,
  balance,
  unsubscribeUrl,
}: LowCreditsProps & EmailExtras) {
  const left = balance <= 0 ? "no credits" : `${formatNumber(balance)} credits`;
  return (
    <EmailLayout
      preview={`${workspaceName} has ${left} left. Top up to keep making ads.`}
      reason={`you're a member of ${workspaceName} and credit alerts are on`}
      unsubscribeUrl={unsubscribeUrl}
    >
      <Title>You&apos;re running low on credits</Title>
      <Paragraph>
        {workspaceName} has <strong>{left}</strong> left.
      </Paragraph>
      <Note tone="warning">
        A standard ad needs {formatNumber(creditCosts.standardAd.credits)} credits, an HD ad{" "}
        {formatNumber(creditCosts.hdAd.credits)}.
      </Note>
      <CtaButton href={emailUrl(appHref("billing"))}>Get more credits</CtaButton>
      <Paragraph muted>
        Plans add fresh credits every month, and extra credit packs work on any plan.
      </Paragraph>
    </EmailLayout>
  );
}
