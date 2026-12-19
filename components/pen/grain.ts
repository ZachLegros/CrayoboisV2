// The tiles are cached forever: change this whenever they are rendered differently
export const GRAIN_VERSION = 5;

// Tile of wood grain made by the server from a material's photo. Use "small" for
// thumbnails.
export const getGrainUrl = (image: string, size: "full" | "small" = "full") =>
  image.startsWith("/api/images/")
    ? `${image}/grain?v=${GRAIN_VERSION}${size === "small" ? "&size=small" : ""}`
    : image;
