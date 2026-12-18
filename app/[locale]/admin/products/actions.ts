"use server";

import { isAdmin } from "@/lib/auth";
import prisma from "@/lib/prisma";
import type { Product } from "@prisma/client";
import snakeCase from "lodash.snakecase";
import { v4 } from "uuid";
import { uploadImage } from "../actions";

export async function getProducts(): Promise<Product[]> {
  if (await isAdmin()) {
    return await prisma.product.findMany();
  }
  return [];
}

export async function updateProductInDb(product: Product) {
  if (await isAdmin()) {
    await prisma.product.update({
      where: { id: product.id },
      data: { ...product },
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

    const url = await uploadImage(
      image,
      "products",
      `${snakeCase(name)}_${v4()}.jpg`,
      {
        width: 1024,
        height: 1024,
        fit: "cover",
      },
    );
    if (!url) throw new Error("Error uploading image");

    console.log("New product image url:", url);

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
