"use server";

import type { Hardware } from "@prisma/client";
import { isAdmin } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { uploadImage } from "../actions";

export async function getHardwares(): Promise<Hardware[]> {
  if (await isAdmin()) {
    return await prisma.hardware.findMany();
  }
  return [];
}

export async function updateHardwareInDb(id: string, data: Partial<Hardware>) {
  if (await isAdmin()) {
    await prisma.hardware.update({
      where: { id },
      data,
    });
    return true;
  }
  return false;
}

export async function addNewHardware({
  name,
  price,
  quantity,
  image,
  color,
}: {
  name: string;
  price: number;
  quantity: number;
  image: string;
  color: string;
}) {
  try {
    if (!(await isAdmin())) throw new Error("Not admin");

    const url = await uploadImage(image, 1024);
    if (!url) throw new Error("Error uploading image");

    await prisma.hardware.create({
      data: {
        name,
        price: parseFloat(price.toFixed(2)),
        quantity,
        color,
        image: url,
      },
    });

    return true;
  } catch (error) {
    console.error(error);
    return false;
  }
}
