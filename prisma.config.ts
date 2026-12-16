import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Optional here so `prisma generate` (run on install) works before .env exists.
    // Commands that touch the database still fail clearly without it.
    url: process.env.DATABASE_URL ?? "",
  },
});
