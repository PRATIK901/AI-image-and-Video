import { comparisonContent } from "@config/landing";
import { siteConfig } from "@config/site";
import { SectionHeading } from "@/components/marketing/section-heading";
import { FadeIn } from "@/components/motion/fade-in";
import { cn } from "@/lib/utils";

type Cell = { value: string; note?: string };

function CellContent({ cell, highlight }: { cell: Cell; highlight?: boolean }) {
  return (
    <>
      <span
        className={cn(
          "block font-semibold",
          highlight ? "font-heading text-lg text-foreground sm:text-xl" : "text-foreground/85",
        )}
      >
        {cell.value}
      </span>
      {cell.note && <span className="mt-0.5 block text-xs text-muted-foreground">{cell.note}</span>}
    </>
  );
}

// Brand vs creator-made UGC vs other AI UGC tools. Values live in config/landing.ts
// (with notes on how to keep them provable).
export function ComparisonTable() {
  const { eyebrow, title, description, columns, rows, footnote } = comparisonContent;
  // Highlighted column: a soft brand tint down the whole column.
  const ours = "bg-brand-violet/[0.08]";

  return (
    <section
      id="compare"
      aria-labelledby="compare-title"
      className="scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28"
    >
      <div className="mx-auto max-w-5xl">
        <SectionHeading
          id="compare-title"
          eyebrow={eyebrow}
          title={title}
          description={description}
        />

        <FadeIn className="mt-12">
          <p aria-hidden className="mb-3 text-center text-xs text-muted-foreground sm:hidden">
            Swipe to compare →
          </p>
          {/* Scrolls sideways on small phones; focusable so keyboard users can scroll it too */}
          <div
            role="region"
            aria-labelledby="compare-title"
            tabIndex={0}
            className="overflow-x-auto rounded-3xl glass focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <caption className="sr-only">
                Price per ad, time, languages and variations: {siteConfig.name} compared with{" "}
                {columns.creator} and {columns.ai}.
              </caption>
              <thead>
                <tr className="border-b border-border">
                  <th scope="col" className="w-[22%] p-4 sm:p-5">
                    <span className="sr-only">Compare</span>
                  </th>
                  <th scope="col" className={cn("relative w-[30%] p-4 sm:p-5", ours)}>
                    <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-brand-gradient" />
                    <span className="text-brand-gradient font-heading text-lg font-bold">
                      {siteConfig.name}
                    </span>
                  </th>
                  <th scope="col" className="p-4 font-semibold text-muted-foreground sm:p-5">
                    {columns.creator}
                  </th>
                  <th scope="col" className="p-4 font-semibold text-muted-foreground sm:p-5">
                    {columns.ai}
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label} className="border-b border-border last:border-0">
                    <th scope="row" className="p-4 font-medium text-muted-foreground sm:p-5">
                      {row.label}
                    </th>
                    <td className={cn("p-4 sm:p-5", ours)}>
                      <CellContent cell={row.ours} highlight />
                    </td>
                    <td className="p-4 sm:p-5">
                      <CellContent cell={row.creator} />
                    </td>
                    <td className="p-4 sm:p-5">
                      <CellContent cell={row.ai} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-pretty text-muted-foreground">{footnote}</p>
        </FadeIn>
      </div>
    </section>
  );
}
