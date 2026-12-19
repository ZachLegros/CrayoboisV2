import cutouts from "./cutouts.json";

// Photos of the hardware in public/hardware, laid flat and with the wood removed.
// The outlines say where the wood goes, in pixels of the photo.
export type Cutout = {
  src: string;
  width: number;
  height: number;
  wood: { x: number; y: number; width: number; height: number; outline: string }[];
};

export const slugify = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// Null for hardware that has no cutout yet: show its photo instead
export function findCutout(hardware: { name: string; color: string }) {
  const slug = slugify(`${hardware.name} ${hardware.color}`);
  if (!Object.hasOwn(cutouts, slug)) return null;
  const cutout = cutouts[slug as keyof typeof cutouts];
  return { ...cutout, src: `/hardware/${slug}.webp` } as Cutout;
}
