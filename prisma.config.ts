// The Prisma CLI does not load .env by itself, so load it here.
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Read directly instead of with env(), which throws when the key is
    // missing. "prisma generate" and "prisma validate" need no database.
    url: process.env.DATABASE_URL,
  },
});
