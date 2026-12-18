"use server";

import type { Product } from "@prisma/client";
import { isAdmin } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { uploadImage } from "../actions";

export async function getProducts(): Promise<Product[]> {
  if (await isAdmin()) {
    return await prisma.product.findMany();
  }
  return [];
}

export async function updateProductInDb(id: string, data: Partial<Product>) {
  if (await isAdmin()) {
    await prisma.product.update({
      where: { id },
      data,
    });
    return true;
  }
  return false;
}

export async function addNewProduct({
  name,
  price,
  quantity,
  image,
  description,
}: {
  name: string;
  price: number;
  quantity: number;
  image: string;
  description: string;
}) {
  try {
    if (!(await isAdmin())) throw new Error("Not admin");

    const url = await uploadImage(image, 1024);
    if (!url) throw new Error("Error uploading image");

    await prisma.product.create({
      data: {
        name,
        price: parseFloat(price.toFixed(2)),
        quantity: quantity,
        description,
        image: url,
      },
    });

    return true;
  } catch (error) {
    console.error(error);
    return false;
  }
}
