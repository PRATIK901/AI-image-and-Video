# src/components/billing

Billing pieces of the signed-in app.

- `checkout-button.tsx` — "Upgrade" / "Buy": asks the payment provider (`startCheckout`) and opens
  its payment page, or the "Payments coming soon" box with WhatsApp / email links.
- `ledger-filters.tsx` — the credit history's "Show" / "When" filters (kept in the address).
- `low-credit-banner.tsx` — "Running low on credits" under the top bar while the balance is below
  `lowCreditThreshold` (`config/billing.ts`); live through `useLiveCredits`.
