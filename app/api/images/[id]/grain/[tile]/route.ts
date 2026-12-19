import { getTileName } from "@/components/pen/grain";
import { GRAIN_SIZES, type GrainSize, getGrain } from "@/lib/grain";
import prisma from "@/lib/prisma";
import { isUuid } from "@/lib/utils";

const SIZES = Object.keys(GRAIN_SIZES) as GrainSize[];

// Makes the tiles of every wood during the build, so that no visitor waits for them.
// Those of woods added later are made once, then kept like the others.
export const dynamic = "force-static";

export async function generateStaticParams() {
  try {
    const materials = await prisma.material.findMany({ select: { image: true } });
    const ids = materials
      .map(({ image }) => image.match(/^\/api\/images\/([^/]+)$/)?.[1] ?? "")
      .filter(isUuid);
    return [...new Set(ids)].flatMap((id) =>
      SIZES.map((size) => ({ id, tile: getTileName(size) })),
    );
  } catch (error) {
    // The site still works, but the first visitors wait for the tiles
    console.warn("No database: the wood grain is not made during the build", error);
    return [];
  }
}

// The grain of the wood in a photo, as a tile that wraps around a pen
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string; tile: string }> },
) {
  const { id, tile } = await params;
  const size = SIZES.find((name) => getTileName(name) === tile);
  if (!size || !isUuid(id)) return new Response(null, { status: 404 });
  const grain = await getGrain(id, size);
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
