import { Button, Column, Heading, Row, Section, Text } from "react-email";
import { emailColors, emailStyles } from "./theme";

// Small building blocks shared by the templates.

export function Title({ children }: { children: React.ReactNode }) {
  return (
    <Heading as="h1" style={emailStyles.heading}>
      {children}
    </Heading>
  );
}

export function Paragraph({
  children,
  muted = false,
}: {
  children: React.ReactNode;
  muted?: boolean;
}) {
  return <Text style={muted ? emailStyles.muted : emailStyles.text}>{children}</Text>;
}

export function CtaButton({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Section style={{ margin: "8px 0 20px" }}>
      <Button href={href} style={emailStyles.button}>
        {children}
      </Button>
    </Section>
  );
}

/** Big numbers side by side (2 or 3), e.g. "3 free ads". */
export function Stats({ items }: { items: { value: string; label: string }[] }) {
  return (
    <Section style={{ margin: "4px 0 20px" }}>
      <Row>
        {items.map((item) => (
          <Column
            key={item.label}
            style={{
              backgroundColor: emailColors.elevated,
              border: `1px solid ${emailColors.border}`,
              borderRadius: 14,
              padding: "14px 12px",
              width: `${Math.floor(100 / items.length)}%`,
              verticalAlign: "top",
            }}
          >
            <Text
              style={{
                margin: 0,
                color: emailColors.foreground,
                fontFamily: emailStyles.fontFamily.display,
                fontSize: 24,
                lineHeight: "30px",
                fontWeight: 700,
              }}
            >
              {item.value}
            </Text>
            <Text style={{ ...emailStyles.muted, margin: "2px 0 0" }}>{item.label}</Text>
          </Column>
        ))}
      </Row>
    </Section>
  );
}

/** A coloured note box (success / warning / danger). */
export function Note({
  tone,
  children,
}: {
  tone: "success" | "warning" | "danger";
  children: React.ReactNode;
}) {
  return (
    <Section
      style={{
        borderLeft: `3px solid ${emailColors[tone]}`,
        backgroundColor: emailColors.elevated,
        borderRadius: 10,
        padding: "10px 14px",
        margin: "0 0 20px",
      }}
    >
      <Text style={{ ...emailStyles.text, margin: 0, fontSize: 14 }}>{children}</Text>
    </Section>
  );
}

/** Numbers as people read them in India ("12,000"). */
export const formatNumber = (value: number) => value.toLocaleString("en-IN");

/** "19 Jan 2027" (India time). */
export const formatDay = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
