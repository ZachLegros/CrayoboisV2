import { type ClientOrder, OrderStatus } from "@prisma/client";
import { type ClassValue, clsx } from "clsx";
import dayjslib from "dayjs";
import "dayjs/locale/fr-ca";
import { twMerge } from "tailwind-merge";

dayjslib.locale("fr-ca");
export const dayjs = dayjslib;

export const formatDate = (date: Date | string, locale: string) =>
  dayjs(date)
    .locale(locale === "fr" ? "fr-ca" : "en")
    .format(locale === "fr" ? "D MMMM YYYY" : "MMMM D, YYYY");

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const isUuid = (value: string) => uuid.test(value);

export function map(
  value: number,
  oldRange: [number, number],
  newRange: [number, number],
) {
  const newValue =
    ((value - oldRange[0]) * (newRange[1] - newRange[0])) /
      (oldRange[1] - oldRange[0]) +
    newRange[0];
  return Math.round(Math.min(Math.max(newValue, newRange[0]), newRange[1]));
}

export function hexTransp(value: number) {
  if (value > 100 || value < 0) return "ff";
  const byteValue = map(value, [0, 100], [0, 255]);
  let hexValue = byteValue.toString(16);
  if (hexValue.length === 1) hexValue = `0${hexValue}`;
  return hexValue;
}

export function safeLocalStorageGet(key: string) {
  if (typeof localStorage === "undefined") return null;
  return localStorage.getItem(key);
}

export function safeLocalStorageSet(key: string, value: string) {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(key, value);
}

export function orderStatus(status: OrderStatus) {
  switch (status) {
    case OrderStatus.pending:
      return "En attente";
    case OrderStatus.shipped:
      return "Livrée";
    case OrderStatus.cancelled:
      return "Annulée";
    default:
      return status;
  }
}

export function getNetAmount(order: ClientOrder) {
  return order.amount - order.tax - order.shipping;
}
