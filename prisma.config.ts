import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  // Migrations need the connection without pooling
  datasource: { url: process.env.DIRECT_URL },
});
