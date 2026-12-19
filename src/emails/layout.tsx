import { Body, Container, Head, Hr, Html, Link, Preview, Section, Text } from "react-email";
import { appHref } from "@config/app";
import { company } from "@config/company";
import { siteConfig } from "@config/site";
import { emailUrl } from "./links";
import { emailColors, emailStyles } from "./theme";

// The frame of every email: dark background, the brand mark, a card for the content, and a
// footer that says why the email came, with links to the email settings and (for emails people
// can switch off) a one-click unsubscribe.

/** Added by the sender, not stored with the email: the signed one-click unsubscribe link. */
export type EmailExtras = { unsubscribeUrl?: string | null };

export type EmailFrame = {
  /** Inbox preview line (shown next to the subject). */
  preview: string;
  /** Why this person gets this email, e.g. "you made an ad". */
  reason: string;
  /** Link that switches this kind of email off (none for account emails). */
  unsubscribeUrl?: string | null;
  children: React.ReactNode;
};

export function EmailLayout({ preview, reason, unsubscribeUrl, children }: EmailFrame) {
  return (
    <Html lang="en" dir="ltr">
      <Head>
        {/* tell email apps this email is already dark, so they don't invert it */}
        <meta name="color-scheme" content="dark" />
        <meta name="supported-color-schemes" content="dark" />
      </Head>
      <Preview>{preview}</Preview>
      <Body style={emailStyles.body}>
        <Container style={emailStyles.container}>
          <Section style={{ padding: "8px 4px 20px" }}>
            <table role="presentation" cellPadding={0} cellSpacing={0}>
              <tbody>
                <tr>
                  <td
                    width={32}
                    height={32}
                    align="center"
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 9,
                      backgroundColor: emailColors.violet,
                      backgroundImage: emailStyles.button.backgroundImage,
                      color: emailColors.background,
                      fontSize: 14,
                      lineHeight: "32px",
                    }}
                  >
                    ▶
                  </td>
                  <td style={{ paddingLeft: 10 }}>
                    <Link
                      href={emailUrl("/")}
                      style={{
                        color: emailColors.foreground,
                        fontFamily: emailStyles.fontFamily.display,
                        fontSize: 18,
                        fontWeight: 700,
                        textDecoration: "none",
                      }}
                    >
                      {siteConfig.name}
                    </Link>
                  </td>
                </tr>
              </tbody>
            </table>
          </Section>
          <Section style={emailStyles.card}>{children}</Section>
          <Section style={{ padding: "20px 8px 0" }}>
            <Text style={emailStyles.muted}>
              You&apos;re getting this email because {reason}.{" "}
              <Link
                href={emailUrl(`${appHref("settings")}#email-preferences`)}
                style={emailStyles.link}
              >
                Email settings
              </Link>
              {unsubscribeUrl && (
                <>
                  {" · "}
                  <Link href={unsubscribeUrl} style={emailStyles.link}>
                    Unsubscribe
                  </Link>
                </>
              )}
            </Text>
            <Hr style={{ borderColor: emailColors.border, margin: "12px 0" }} />
            <Text style={{ ...emailStyles.muted, fontSize: 12 }}>
              {company.legalName} · {company.registeredAddress}
              <br />
              Questions? Reply to this email or write to{" "}
              <Link href={`mailto:${siteConfig.supportEmail}`} style={emailStyles.link}>
                {siteConfig.supportEmail}
              </Link>
              .
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
