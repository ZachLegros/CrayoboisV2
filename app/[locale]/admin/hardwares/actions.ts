"use server";

import { isAdmin } from "@/lib/auth";
import prisma from "@/lib/prisma";
import type { Hardware } from "@prisma/client";
import snakeCase from "lodash.snakecase";
import { v4 } from "uuid";
import { uploadImage } from "../actions";

export async function getHardwares(): Promise<Hardware[]> {
  if (await isAdmin()) {
    return await prisma.hardware.findMany();
  }
  return [];
}

export async function updateHardwareInDb(hardware: Hardware) {
  if (await isAdmin()) {
    await prisma.hardware.update({
      where: { id: hardware.id },
      data: { ...hardware },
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

    const url = await uploadImage(
      image,
      "inventory",
      `hardwares/${snakeCase(name)}_${v4()}.jpg`,
      { width: 256, height: 256, fit: "cover" },
    );
    if (!url) throw new Error("Error uploading image");

    console.log("New hardware image url:", url);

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
