"use server";

import { getSessionUser } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function getUserOrders() {
  const user = await getSessionUser();
  if (!user) return [];

  // Orders placed without signing in are found by email, so it must be verified
  return prisma.clientOrder.findMany({
    where: {
      OR: [
        { user_id: user.id },
        ...(user.emailVerified ? [{ payer_email: user.email.toLowerCase() }] : []),
      ],
    },
  });
}
