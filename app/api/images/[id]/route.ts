import prisma from "@/lib/prisma";
import { isUuid } from "@/lib/utils";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) return new Response(null, { status: 404 });
  const image = await prisma.image.findUnique({ where: { id } });
  if (!image) return new Response(null, { status: 404 });
  // An image never changes once saved, so it can be cached forever
  return new Response(new Uint8Array(image.data), {
    headers: {
      "Content-Type": image.type,
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
