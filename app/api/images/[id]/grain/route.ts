import { getGrain } from "@/lib/grain";
import { isUuid } from "@/lib/utils";

// The grain of the wood in a photo, as a tile that wraps around a pen
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) return new Response(null, { status: 404 });
  const size = new URL(req.url).searchParams.get("size");
  const grain = await getGrain(id, size === "small" ? "small" : "full");
  if (!grain) return new Response(null, { status: 404 });
  // Derived from an image that never changes, so it can be cached forever
  return new Response(new Uint8Array(Buffer.from(grain, "base64")), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
