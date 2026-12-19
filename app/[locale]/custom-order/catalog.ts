import type { Hardware, Material } from "@prisma/client";

export type SortOrder = "color" | "asc" | "desc";

export type WoodFilters = {
  type: string | null;
  origin: string | null;
  sort: SortOrder;
};

export const noFilters: WoodFilters = { type: null, origin: null, sort: "color" };

// Materials arrive from the server already sorted by color
export function filterMaterials(materials: Material[], filters: WoodFilters) {
  const { type, origin, sort } = filters;
  const result = materials.filter(
    (material) =>
      (type === null || material.type === type) &&
      (origin === null || material.origin === origin),
  );
  if (sort === "asc") result.sort((a, b) => a.price - b.price);
  if (sort === "desc") result.sort((a, b) => b.price - a.price);
  return result;
}

// Values of a field, most common first
export function getOptions(materials: Material[], field: "type" | "origin") {
  const counts = new Map<string, number>();
  for (const material of materials)
    counts.set(material[field], (counts.get(material[field]) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([value]) => value);
}

export type HardwareModel = { name: string; finishes: Hardware[] };

// One row per finish in the database, but one model for the customer
export function groupByModel(hardwares: Hardware[]): HardwareModel[] {
  const models = new Map<string, Hardware[]>();
  for (const hardware of hardwares)
    models.set(hardware.name, [...(models.get(hardware.name) ?? []), hardware]);
  return [...models.entries()].map(([name, finishes]) => ({ name, finishes }));
}
