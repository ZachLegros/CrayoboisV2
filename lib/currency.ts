import { headers } from "next/headers";

export type LocalCurrency = { code: "CAD" | "USD" | "EUR"; perCad: number };

const CAD: LocalCurrency = { code: "CAD", perCad: 1 };

// Countries that use the euro and where Stripe's Adaptive Pricing is available
const EURO_COUNTRIES =
  "AD AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MC ME MT NL PT SI SK SM VA".split(
    " ",
  );

// Stripe adds 2 to 4% to its exchange rate. Count the most, so that the payment
// form does not ask for more than the site announced.
const STRIPE_MARGIN = 1.04;

const getCode = (country: string | null) => {
  if (country === "US") return "USD";
  return country && EURO_COUNTRIES.includes(country) ? "EUR" : "CAD";
};

// The currency in which to display prices, from the visitor's country like Stripe
// does. Without a country header or an exchange rate, prices stay in CAD.
export async function getLocalCurrency(): Promise<LocalCurrency> {
  const list = await headers();
  const code = getCode(list.get("x-vercel-ip-country") ?? list.get("cf-ipcountry"));
  if (code === "CAD") return CAD;

  try {
    const series = `FX${code}CAD`;
    const res = await fetch(
      `https://www.bankofcanada.ca/valet/observations/${series}/json?recent=1`,
      { next: { revalidate: 3600 }, signal: AbortSignal.timeout(3000) },
    );
    const rate = Number((await res.json()).observations[0][series].v);
    return rate > 0 ? { code, perCad: STRIPE_MARGIN / rate } : CAD;
  } catch (err) {
    console.error("Exchange rate unavailable:", err);
    return CAD;
  }
}
