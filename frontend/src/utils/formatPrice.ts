const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

export default function formatPrice(amount: number) {
  return currency.format(amount);
}
