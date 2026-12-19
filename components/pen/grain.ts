// Strip of wood grain cut out of a material's photo by the server
export const getGrainUrl = (image: string) =>
  image.startsWith("/api/images/") ? `${image}/grain` : image;
