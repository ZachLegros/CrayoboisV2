// Strip of wood grain cut out of a material's photo by the server. The strips are
// cached forever: change the version whenever they are rendered differently.
export const getGrainUrl = (image: string) =>
  image.startsWith("/api/images/") ? `${image}/grain?v=3` : image;
