"use server";

import type { ClientOrder, OrderStatus } from "@prisma/client";
import { isAdmin } from "@/lib/auth";
import prisma from "@/lib/prisma";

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
