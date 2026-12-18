"use server";

import { isAdmin } from "@/lib/auth";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import sharp, { type ResizeOptions } from "sharp";

export async function uploadImage(
  base64JpgImg: string,
  bucketId: string,
  storagePath: string,
  resizeOptions: ResizeOptions,
) {
  try {
    if (!(await isAdmin())) throw new Error("Not admin");

    const supabase = createServiceRoleClient();

    const imageWithoutB64Header = base64JpgImg.split(";base64,").pop() as string;

    const binaryImage = Buffer.from(imageWithoutB64Header, "base64");
    // resize image
    const jpg = await sharp(binaryImage)
      .resize(resizeOptions)
      .jpeg({ quality: 75 })
      .toBuffer();

    const { data, error } = await supabase.storage
      .from(bucketId)
      .upload(storagePath, jpg, {
        upsert: true,
        contentType: "image/jpg",
      });

    if (error) {
      throw error;
    }

    const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucketId}/${data.path}`;
    return url;
  } catch (error) {
    console.error("Error uploading image", error);
    return null;
  }
}
