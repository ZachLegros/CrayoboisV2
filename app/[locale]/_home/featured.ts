// The showpieces of the home page, by name: the woods with the richest figure and the
// sharpest photos, and the most refined pens. The custom order page has the others.
const WOODS = new Set([
  "Ébène",
  "Loupe d'érable teinté noir",
  "Loupe d'érable teinté bleu",
  "Loupe d'érable teinté bleu océanique",
  "Loupe d'érable teinté bleu électrique",
  "Loupe d'érable teinté violet",
  "Loupe d'érable teinté rouge",
  "Loupe d'amboine",
  "Loupe d'afzélia",
  "Wengé",
  "Loupe d'érable teinté orange crépuscule",
  "Cocobolo",
  "Zingana",
  "Olivier",
  "Bocote",
  "Loupe d'érable teinté brun café",
]);
const PENS = new Set(["Cigar", "Bolt action"]);

type Item = { name: string; quantity: number };

// In stock only. When none is left, such as after they were renamed, everything is
// shown rather than nothing.
const feature = <T extends Item>(items: T[], names: Set<string>) => {
  const featured = items.filter(
    ({ name, quantity }) => quantity > 0 && names.has(name),
  );
  return featured.length > 0 ? featured : items;
};

export const featureWoods = <T extends Item>(woods: T[]) => feature(woods, WOODS);
export const featurePens = <T extends Item>(pens: T[]) => feature(pens, PENS);
