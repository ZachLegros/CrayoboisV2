"use server";

import { resolveCart } from "@/lib/checkout";
import prisma from "@/lib/prisma";
import type { CartItems } from "./types";

export const syncCart = async (cart: CartItems) => resolveCart(cart);

export const fetchShippingMethods = async () => prisma.shipping.findMany();
