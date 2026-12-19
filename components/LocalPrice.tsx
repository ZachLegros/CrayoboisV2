"use client";

import { useLocale } from "next-intl";
import { createContext, type ReactNode, useContext } from "react";
import type { LocalCurrency } from "@/lib/currency";
import { formatPrice } from "@/lib/currencyFormatter";

const CurrencyContext = createContext<LocalCurrency>({ code: "CAD", perCad: 1 });

export function CurrencyProvider(props: {
  currency: LocalCurrency;
  children: ReactNode;
}) {
  return <CurrencyContext value={props.currency}>{props.children}</CurrencyContext>;
}

// Displays CAD prices in the visitor's currency. For display only: amounts are
// always computed, sent and saved in CAD.
export function useLocalPrice() {
  const { code, perCad } = useContext(CurrencyContext);
  const locale = useLocale();
  return {
    code,
    format: (cadAmount: number) => formatPrice(cadAmount * perCad, code, locale),
  };
}

export default function LocalPrice(props: { amount: number }) {
  return useLocalPrice().format(props.amount);
}
