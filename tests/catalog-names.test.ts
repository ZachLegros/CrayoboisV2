import { expect, test } from "bun:test";
import type { Hardware, Material } from "@prisma/client";
import { catalogName, productName } from "@/lib/catalog-names";
import { customProductFactory } from "@/lib/productUtils";

const product = customProductFactory(
  { id: "m", name: "Loupe d'érable teinté sarcelle", price: 1 } as Material,
  { id: "h", name: "Classique rond", color: "Or", price: 1 } as Hardware,
);

test("translates the catalog on English pages only", () => {
  expect(catalogName("Métallique", "en")).toBe("Gunmetal");
  expect(catalogName("Métallique", "fr")).toBe("Métallique");
  expect(catalogName("Loupe d’érable", "en")).toBe("Maple burl");
});

test("keeps names that have no translation", () => {
  expect(catalogName("Nouveau bois", "en")).toBe("Nouveau bois");
});

test("names custom products in the language of the page", () => {
  expect(productName(product, "en")).toBe(
    "Teal dyed maple burl, Classic round top, Gold",
  );
  expect(productName(product, "fr")).toBe(
    "Loupe d'érable teinté sarcelle, Classique rond Or",
  );
});
