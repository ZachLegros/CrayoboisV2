import type { Hardware, Material } from "@prisma/client";
import { type DbProduct, isCustomProductWithComponents } from "./productUtils";

// The catalog is written in French in the admin, and its French names are also keys:
// for the cutouts, the 3D models and the filters. Translate only what is displayed.
// A name missing from here, such as a new wood, is shown in French.
const english: Record<string, string> = {
  // Woods
  "Acacia koa claire": "Light koa",
  Acajou: "Mahogany",
  "Afzélia xylocarpa": "Afzelia xylocarpa",
  "Bois de rose": "Rosewood",
  "Bois recyclé": "Reclaimed wood",
  Cerisier: "Cherry",
  Houx: "Holly",
  "Loupe d'afzélia": "Afzelia burl",
  "Loupe d'amboine": "Amboyna burl",
  "Loupe de bouleau": "Birch burl",
  "Loupe de frêne noir stabilisé": "Stabilized black ash burl",
  "Loupe de gmelia blond": "Blond gmelina burl",
  "Loupe de séquoia foncée": "Dark redwood burl",
  Olivier: "Olivewood",
  Padouk: "Padauk",
  "Sequoia ondulé": "Curly redwood",
  Wengé: "Wenge",
  Zingana: "Zebrawood",
  Ébène: "Ebony",
  "Loupe d'érable": "Maple burl",
  "Loupe d'érable teinté bleu": "Blue dyed maple burl",
  "Loupe d'érable teinté bleu océanique": "Ocean blue dyed maple burl",
  "Loupe d'érable teinté bleu électrique": "Electric blue dyed maple burl",
  "Loupe d'érable teinté blond": "Blond dyed maple burl",
  "Loupe d'érable teinté brun café": "Coffee brown dyed maple burl",
  "Loupe d'érable teinté doré": "Golden dyed maple burl",
  "Loupe d'érable teinté double jaune et rouge":
    "Yellow and red double-dyed maple burl",
  "Loupe d'érable teinté double orange et noir":
    "Orange and black double-dyed maple burl",
  "Loupe d'érable teinté double rouge et jaune":
    "Red and yellow double-dyed maple burl",
  "Loupe d'érable teinté noir": "Black dyed maple burl",
  "Loupe d'érable teinté orange crépuscule": "Sunset orange dyed maple burl",
  "Loupe d'érable teinté rose extrême": "Hot pink dyed maple burl",
  "Loupe d'érable teinté rouge": "Red dyed maple burl",
  "Loupe d'érable teinté rouge naturel": "Natural red dyed maple burl",
  "Loupe d'érable teinté sarcelle": "Teal dyed maple burl",
  "Loupe d'érable teinté vert": "Green dyed maple burl",
  "Loupe d'érable teinté violet": "Purple dyed maple burl",
  "Érable ondé teinté bleu océanique": "Ocean blue dyed curly maple",
  "Érable ondé teinté bleu électrique": "Electric blue dyed curly maple",
  "Érable ondé teinté jaune": "Yellow dyed curly maple",
  "Érable ondé teinté noir": "Black dyed curly maple",
  "Érable ondé teinté orange": "Orange dyed curly maple",
  "Érable ondé teinté rose extrême": "Hot pink dyed curly maple",
  "Érable ondé teinté rouge": "Red dyed curly maple",
  "Érable ondé teinté vert": "Green dyed curly maple",
  "Érable ondé teinté violet": "Purple dyed curly maple",

  // Types of wood
  Exotique: "Exotic",
  "Exotique exceptionnel": "Rare exotic",
  Feuillu: "Hardwood",
  "Loupe d'érable teinté": "Dyed maple burl",
  "Loupe d'érable teinté double": "Double-dyed maple burl",
  Ondé: "Curly",
  Recyclé: "Reclaimed",

  // Origins
  Afrique: "Africa",
  "Amérique centrale": "Central America",
  "Amérique du Nord": "North America",
  "Asie du Sud-Est": "Southeast Asia",
  Bethléem: "Bethlehem",
  Californie: "California",
  "États-Unis et Canada": "United States and Canada",
  Fidji: "Fiji",
  Inconnu: "Unknown",
  Indonésie: "Indonesia",
  "Norvège et Finlande": "Norway and Finland",
  Québec: "Quebec",

  // Hardware
  Classique: "Classic",
  "Classique plat": "Classic flat top",
  "Classique rond": "Classic round top",
  "Cuillère à café": "Coffee scoop",
  Européen: "European",
  "Mini Portemine à Dessin": "Mini sketch pencil",
  "Multifonction 4 en 1": "4-in-1 multifunction",
  "Portemine cigar": "Cigar mechanical pencil",
  "Portemine executive": "Executive mechanical pencil",
  "Portemine vertex": "Vertex mechanical pencil",
  "Rasoir Fusion": "Fusion razor",
  "Stylo-plume atrax": "Atrax fountain pen",
  "Stylo-plume baron": "Baron fountain pen",

  // Finishes
  Inox: "Stainless steel",
  Métallique: "Gunmetal",
  Or: "Gold",
};

// A name, type, origin or color of the catalog, in the language of the page
export function catalogName(text: string, locale: string) {
  const key = text.normalize("NFC").replaceAll("’", "'").trim();
  return locale === "en" && Object.hasOwn(english, key) ? english[key] : text;
}

export function customProductName(
  material: Pick<Material, "name">,
  hardware: Pick<Hardware, "name" | "color">,
  locale: string,
) {
  const [wood, model, finish] = [material.name, hardware.name, hardware.color].map(
    (text) => catalogName(text, locale),
  );
  return locale === "en"
    ? `${wood}, ${model}, ${finish}`
    : `${wood}, ${model} ${finish}`;
}

// Carts and orders keep the French name of custom products, so build it again
export const productName = (product: DbProduct, locale: string) =>
  locale === "en" && isCustomProductWithComponents(product)
    ? customProductName(product.material, product.hardware, locale)
    : product.name;
