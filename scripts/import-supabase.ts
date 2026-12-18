import { type Prisma, PrismaClient } from "@prisma/client";

// One-time copy of the store from Supabase. The source is only read.
// SOURCE_DATABASE_URL=... DATABASE_URL=... bun scripts/import-supabase.ts [--replace]
const source = new PrismaClient({ datasourceUrl: process.env.SOURCE_DATABASE_URL });
const target = new PrismaClient();

const replace = process.argv.includes("--replace");
const read = (table: string) =>
  source.$queryRawUnsafe<any[]>(`select * from public."${table}"`);

const [products, materials, hardwares, shippings, orders, ongoing] =
  await Promise.all([
    read("product"),
    read("material"),
    read("hardware"),
    read("shipping"),
    read("clientOrder"),
    source.$queryRaw<any[]>`
      select id from public."checkoutSession" where status = 'ongoing'`,
  ]);
if (ongoing.length > 0)
  throw new Error(`${ongoing.length} checkouts are in progress, try again later`);

const newOrders = await target.clientOrder.count({
  where: { checkout_sid: { not: null } },
});
if (newOrders > 0) throw new Error("The target already has new orders, stopping");
if (
  !replace &&
  (await target.product.count()) + (await target.clientOrder.count()) > 0
)
  throw new Error("The target is not empty, use --replace to overwrite it");

// Old image URLs also appear inside past orders
const dump = JSON.stringify({ products, materials, hardwares, orders });
const urls = [
  ...new Set(dump.match(/https:\/\/[a-z]+\.supabase\.co\/storage\/[^"\\]+/g) ?? []),
];
const images = new Map<string, { id: string; data: Buffer; type: string }>();
const missing: string[] = [];
for (const url of urls) {
  const res = await fetch(url);
  const type = res.headers.get("content-type") ?? "";
  if (!res.ok || !type.startsWith("image/")) {
    missing.push(url);
    continue;
  }
  const data = Buffer.from(await res.arrayBuffer());
  images.set(url, {
    id: crypto.randomUUID(),
    data,
    type: type === "image/jpg" ? "image/jpeg" : type,
  });
}
const withNewUrls = <T>(value: T): T => {
  if (typeof value === "string") {
    const image = images.get(value);
    return (image ? `/api/images/${image.id}` : value) as T;
  }
  if (Array.isArray(value)) return value.map(withNewUrls) as T;
  if (value && typeof value === "object" && !(value instanceof Date))
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [key, withNewUrls(child)]),
    ) as T;
  return value;
};

await target.$transaction(
  async (tx) => {
    await tx.checkoutSession.deleteMany();
    await tx.clientOrder.deleteMany();
    await tx.product.deleteMany();
    await tx.material.deleteMany();
    await tx.hardware.deleteMany();
    await tx.shipping.deleteMany();
    await tx.image.deleteMany();
    for (const data of images.values()) await tx.image.create({ data });
    await tx.product.createMany({ data: withNewUrls(products) });
    await tx.material.createMany({ data: withNewUrls(materials) });
    await tx.hardware.createMany({ data: withNewUrls(hardwares) });
    await tx.shipping.createMany({ data: shippings });
    await tx.clientOrder.createMany({
      data: orders.map(({ user_id, products, custom_products, ...order }) => ({
        ...order,
        payer_email: order.payer_email.toLowerCase(),
        products: (withNewUrls(products) ?? undefined) as Prisma.InputJsonValue,
        custom_products: (withNewUrls(custom_products) ??
          undefined) as Prisma.InputJsonValue,
      })),
    });
    await tx.$executeRaw`
      select setval(pg_get_serial_sequence('"clientOrder"', 'order_no'),
        greatest((select max(order_no) from "clientOrder"), 1))`;
  },
  { timeout: 120_000 },
);

const total = await target.clientOrder.aggregate({ _sum: { amount: true } });
const sourceTotal = orders.reduce((acc, order) => acc + order.amount, 0);
console.table({
  products: [products.length, await target.product.count()],
  materials: [materials.length, await target.material.count()],
  hardwares: [hardwares.length, await target.hardware.count()],
  shippings: [shippings.length, await target.shipping.count()],
  orders: [orders.length, await target.clientOrder.count()],
  orderTotal: [sourceTotal.toFixed(2), (total._sum.amount ?? 0).toFixed(2)],
  images: [urls.length, await target.image.count()],
});
if (missing.length > 0) console.warn("Images that could not be copied:", missing);
await Promise.all([source.$disconnect(), target.$disconnect()]);
