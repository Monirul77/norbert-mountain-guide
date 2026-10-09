import { defineConfig } from "drizzle-kit";

import { resolveDatabasePath } from "./src/db/client.js";

export default defineConfig({
  dialect: "sqlite",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  casing: "snake_case",
  dbCredentials: {
    url: resolveDatabasePath(process.env.DATABASE_URL ?? "file:./data/norbert.sqlite"),
  },
  strict: true,
  verbose: true,
});
