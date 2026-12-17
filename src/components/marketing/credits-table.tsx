import { CoinsIcon } from "lucide-react";
import { pricingContent } from "@config/landing";
import { creditCosts } from "@config/pricing";

// "What credits buy": one row per product, from config/pricing.ts.
export function CreditsTable() {
  const { title, description } = pricingContent.creditsTable;
  return (
    <section aria-labelledby="credits-table-title" className="rounded-3xl glass p-5 sm:p-8">
      <h2 id="credits-table-title" className="flex items-center gap-2 text-2xl font-bold">
        <CoinsIcon aria-hidden className="size-6 text-brand-cyan" />
        {title}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      <table className="mt-6 w-full border-collapse text-left text-sm">
        <thead className="sr-only">
          <tr>
            <th scope="col">What you make</th>
            <th scope="col">Credits</th>
          </tr>
        </thead>
        <tbody>
          {Object.values(creditCosts).map((product) => (
            <tr key={product.label} className="border-b border-border last:border-0">
              <th scope="row" className="py-3.5 pr-4 font-normal">
                <span className="block font-medium text-foreground">{product.label}</span>
                <span className="block text-xs text-muted-foreground">{product.detail}</span>
              </th>
              <td className="py-3.5 text-right whitespace-nowrap">
                <span className="font-heading text-lg font-bold">
                  {product.credits.toLocaleString("en-IN")}
                </span>{" "}
                <span className="text-muted-foreground">credits</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
