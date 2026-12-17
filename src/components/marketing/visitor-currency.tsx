import { CurrencyProvider } from "@/components/marketing/pricing-currency";
import { getVisitorCurrency } from "@/lib/visitor-currency";

// Picks INR or USD from the visitor's country and gives it to everything inside.
// It reads a request header, so ALWAYS wrap it in <Suspense> (the rest of the page
// then stays prerendered and only this part waits for the request).
export async function VisitorCurrency({ children }: { children: React.ReactNode }) {
  const currency = await getVisitorCurrency();
  return <CurrencyProvider initialCurrency={currency}>{children}</CurrencyProvider>;
}
