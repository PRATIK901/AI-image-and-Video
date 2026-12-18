/** "₹1,299", "$29.50", "AED 49" — a product's price, or null when it has none. */
export function formatProductPrice(price: number | null, currency: string | null) {
  if (price === null) return null;
  if (!currency) return price.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  try {
    return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(price);
  } catch {
    return `${currency} ${price}`; // a code Intl doesn't know
  }
}
