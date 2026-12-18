import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

// pg already checks the certificate with "require", but warns that this will change
const connectionString = process.env.DATABASE_URL?.replace(
  "sslmode=require",
  "sslmode=verify-full",
);

const createClient = () =>
  new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const globalForPrisma = globalThis as { prisma?: ReturnType<typeof createClient> };

const prisma = globalForPrisma.prisma ?? createClient();

// Keep one client when the dev server reloads modules
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export default prisma;
