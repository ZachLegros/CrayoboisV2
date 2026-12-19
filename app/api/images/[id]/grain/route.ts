import { renderGrain } from "@/lib/grain";
import prisma from "@/lib/prisma";
import { isUuid } from "@/lib/utils";

// The grain of the wood in a photo, as a horizontal strip
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) return new Response(null, { status: 404 });
  const image = await prisma.image.findUnique({ where: { id } });
  if (!image) return new Response(null, { status: 404 });
  const grain = await renderGrain(Buffer.from(image.data));
  // Derived from an image that never changes, so it can be cached forever
  return new Response(new Uint8Array(grain), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
