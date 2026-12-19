"use server";

import type { Material } from "@prisma/client";
import { isAdmin } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { uploadImage } from "../actions";

export async function getMaterials(): Promise<Material[]> {
  if (await isAdmin()) {
    return await prisma.material.findMany();
  }
  return [];
}

export async function updateMaterialInDb(id: string, data: Partial<Material>) {
  if (await isAdmin()) {
    await prisma.material.update({
      where: { id },
      data,
    });
    return true;
  }
  return false;
}

export async function addNewMaterial({
  name,
  price,
  quantity,
  image,
  origin,
  type,
}: {
  name: string;
  price: number;
  quantity: number;
  image: string;
  origin: string;
  type: string;
}) {
  try {
    if (!(await isAdmin())) throw new Error("Not admin");

    const url = await uploadImage(image, 1024);
    if (!url) throw new Error("Error uploading image");

    await prisma.material.create({
      data: {
        name,
        price: parseFloat(price.toFixed(2)),
        quantity: quantity,
        origin,
        type,
        nature: "bois",
        image: url,
      },
    });

    return true;
  } catch (error) {
    console.error(error);
    return false;
  }
}
