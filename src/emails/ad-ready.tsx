import { Img, Link } from "react-email";
import { adHref } from "@config/app";
import { EmailLayout, type EmailExtras } from "./layout";
import { emailUrl } from "./links";
import { CtaButton, Paragraph, Title } from "./parts";
import { emailColors } from "./theme";

export type AdReadyProps = {
  adId: string;
  adName: string;
  productName: string | null;
  /** finished versions (main ad, hook variations, translations) */
  readyCount: number;
  /** e.g. ["9:16", "4:5"] */
  formats: string[];
  /** the main version's poster, or null */
  thumbnailUrl: string | null;
};

export function AdReadyEmail(props: AdReadyProps & EmailExtras) {
  const link = emailUrl(adHref(props.adId));
  const versions = props.readyCount === 1 ? "1 version" : `${props.readyCount} versions`;
  return (
    <EmailLayout
      preview={`${versions} in ${props.formats.join(", ")}: watch and download.`}
      reason="you made this ad"
      unsubscribeUrl={props.unsubscribeUrl}
    >
      <Title>Your ad is ready 🎬</Title>
      <Paragraph>
        <strong>{props.adName}</strong>
        {props.productName ? ` for ${props.productName}` : ""} is done: {versions}, in{" "}
        {props.formats.join(", ")}.
      </Paragraph>
      {props.thumbnailUrl && (
        <Link href={link}>
          <Img
            src={props.thumbnailUrl}
            alt={`Poster of ${props.adName}`}
            width={240}
            style={{
              width: 240,
              maxWidth: "100%",
              borderRadius: 16,
              border: `1px solid ${emailColors.border}`,
              margin: "0 0 20px",
            }}
          />
        </Link>
      )}
      <CtaButton href={link}>Watch and download</CtaButton>
      <Paragraph muted>
        Every video carries the “AI-generated” label. Want more angles? Open the ad and press “Make
        more variations”.
      </Paragraph>
    </EmailLayout>
  );
}
