import { brandColors, brandGradient } from "@/lib/brand-mark";

// Email look. Email apps can't read our CSS variables or Tailwind classes, so the colours are
// copies of the tokens in src/app/globals.css (brandColors keeps the main ones in sync; the
// rest are below — keep them in sync too). Styles are inline: the most reliable way in email.

export const emailColors = {
  ...brandColors,
  elevated: "#16161d",
  /** white at 8% on the surface colour (email apps don't blend transparent borders well) */
  border: "#23232a",
  success: "#22c55e",
  warning: "#f59e0b",
  danger: "#f43f5e",
};

export { brandGradient };

const sans = "Inter, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const display = "'Space Grotesk', Inter, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";

export const emailStyles = {
  body: { backgroundColor: emailColors.background, margin: 0, padding: "24px 0", fontFamily: sans },
  container: { maxWidth: 560, margin: "0 auto", padding: "0 12px" },
  card: {
    backgroundColor: emailColors.surface,
    border: `1px solid ${emailColors.border}`,
    borderRadius: 20,
    padding: "32px 28px",
  },
  heading: {
    fontFamily: display,
    color: emailColors.foreground,
    fontSize: 26,
    lineHeight: "32px",
    fontWeight: 700,
    margin: "0 0 12px",
  },
  text: { color: emailColors.foreground, fontSize: 15, lineHeight: "24px", margin: "0 0 16px" },
  muted: { color: emailColors.muted, fontSize: 13, lineHeight: "20px", margin: "0 0 12px" },
  button: {
    backgroundColor: emailColors.violet,
    backgroundImage: brandGradient,
    color: emailColors.background,
    fontSize: 15,
    fontWeight: 600,
    borderRadius: 12,
    padding: "14px 24px",
    textDecoration: "none",
    display: "inline-block",
  },
  link: { color: emailColors.cyan, textDecoration: "underline" },
  fontFamily: { sans, display },
} as const;
