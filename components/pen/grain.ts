// The tiles are cached forever: change this whenever they are rendered differently
export const GRAIN_VERSION = 5;

type Size = "full" | "small";

// In the path and not in the query, so that the tiles can be made during the build
export const getTileName = (size: Size) => `v${GRAIN_VERSION}-${size}.webp`;

// Tile of wood grain made by the server from a material's photo. Use "small" for
// thumbnails.
export const getGrainUrl = (image: string, size: Size = "full") =>
  image.startsWith("/api/images/") ? `${image}/grain/${getTileName(size)}` : image;
