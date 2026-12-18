"use server";

import { isAdmin } from "@/lib/auth";
import prisma from "@/lib/prisma";
import type { Material } from "@prisma/client";
import snakeCase from "lodash.snakecase";
import { v4 } from "uuid";
import { uploadImage } from "../actions";

export async function getMaterials(): Promise<Material[]> {
  if (await isAdmin()) {
    return await prisma.material.findMany();
  }
  return [];
}

export async function updateMaterialInDb(material: Material) {
  if (await isAdmin()) {
    await prisma.material.update({
      where: { id: material.id },
      data: { ...material },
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

    const url = await uploadImage(
      image,
      "inventory",
      `materials/${snakeCase(name)}_${v4()}.jpg`,
      { width: 256, height: 256, fit: "cover" },
    );
    if (!url) throw new Error("Error uploading image");

    console.log("New material image url:", url);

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
