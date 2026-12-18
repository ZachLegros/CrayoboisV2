"use server";

import sharp from "sharp";
import { isAdmin } from "@/lib/auth";
import prisma from "@/lib/prisma";

// Save a square JPEG in the database and return its URL
export async function uploadImage(base64Image: string, size: number) {
  try {
    if (!(await isAdmin())) throw new Error("Not admin");

    const input = Buffer.from(
      base64Image.split(";base64,").pop() as string,
      "base64",
    );
    const data = await sharp(input)
      .resize({ width: size, height: size, fit: "cover" })
      .jpeg({ quality: 75 })
      .toBuffer();

    const { id } = await prisma.image.create({
      data: { data, type: "image/jpeg" },
      select: { id: true },
    });
    return `/api/images/${id}`;
  } catch (error) {
    console.error("Error uploading image", error);
    return null;
  }
}
