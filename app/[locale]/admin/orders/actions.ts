"use server";

import { isAdmin } from "@/lib/auth";
import prisma from "@/lib/prisma";
import type { ClientOrder, OrderStatus } from "@prisma/client";

export async function getOrders(): Promise<ClientOrder[]> {
  if (await isAdmin()) {
    return await prisma.clientOrder.findMany();
  }
  return [];
}

export async function updateOrderStatusInDb(
  orderId: string,
  orderStatus: OrderStatus,
) {
  if (await isAdmin()) {
    await prisma.clientOrder.update({
      where: { id: orderId },
      data: { status: orderStatus },
    });
    return true;
  }
  return false;
}
