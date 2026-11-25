import { defineConfig } from "drizzle-kit";

import { resolveDatabaseUrl } from "./src/db/client.js";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  casing: "snake_case",
  dbCredentials: {
    url: resolveDatabaseUrl(
      process.env.DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/norbert",
    ),
  },
  strict: true,
  verbose: true,
});
