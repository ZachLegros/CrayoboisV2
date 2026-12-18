import { PrismaClient } from "@prisma/client";
import sharp from "sharp";

// Adds a small sample catalog. Does nothing if the database already has products.
const prisma = new PrismaClient();

const addImage = async (background: string) => {
  const data = await sharp({
    create: { width: 256, height: 256, channels: 3, background },
  })
    .jpeg()
    .toBuffer();
  const { id } = await prisma.image.create({ data: { data, type: "image/jpeg" } });
  return `/api/images/${id}`;
};

if ((await prisma.product.count()) > 0) {
  console.log("The database already has products, nothing to do.");
} else {
  await prisma.product.create({
    data: { name: "Stylo en érable", price: 40, image: await addImage("#c19a6b") },
  });
  await prisma.material.create({
    data: {
      name: "Cerisier",
      nature: "bois",
      origin: "Québec",
      type: "Feuillu",
      price: 7.99,
      quantity: 10,
      image: await addImage("#8b4513"),
    },
  });
  await prisma.hardware.create({
    data: {
      name: "Classique",
      color: "Or",
      price: 12.99,
      quantity: 10,
      image: await addImage("#d4af37"),
    },
  });
  await prisma.shipping.createMany({
    data: [
      { name: "Sans suivi du colis", price: 4.5 },
      { name: "Avec suivi du colis", price: 12.31 },
      { name: "Gratuit", price: 0 },
    ],
  });
  console.log("Sample catalog added.");
}
await prisma.$disconnect();
