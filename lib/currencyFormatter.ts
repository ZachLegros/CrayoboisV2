export const formatPrice = (amount: number, currency: string, locale: string) =>
  new Intl.NumberFormat(locale === "en" ? "en-CA" : "fr-CA", {
    style: "currency",
    currency,
  }).format(amount);

// The admin is in French
export const cad = (amount: number, locale = "fr") =>
  formatPrice(amount, "CAD", locale);

export const cadPrecision = (amount: number) => {
  return parseFloat(amount.toFixed(2));
};
