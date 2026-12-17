// Brand colours and the brand mark (gradient tile + play icon) for images made with next/og
// (icons, share images). next/og can't read Tailwind classes or CSS variables, so the colours
// are copied from the tokens in src/app/globals.css — keep them in sync if the palette changes.
export const brandColors = {
  background: "#07070a",
  surface: "#0e0e13",
  foreground: "#f4f4f6",
  muted: "#8b8b98",
  violet: "#9b6bff",
  cyan: "#22d3ee",
};
export const brandGradient = `linear-gradient(135deg, ${brandColors.violet} 0%, ${brandColors.cyan} 100%)`;

export function BrandMark({ size, rounded = true }: { size: number; rounded?: boolean }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: brandGradient,
        // iOS rounds the corners itself, so the Apple icon stays square.
        borderRadius: rounded ? size * 0.22 : 0,
      }}
    >
      <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24">
        <path d="M7 4.5v15l12-7.5z" fill={brandColors.background} />
      </svg>
    </div>
  );
}
