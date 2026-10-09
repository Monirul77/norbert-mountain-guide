import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
    // Building a Fastify instance on a cold module cache can exceed the 5s default.
    testTimeout: 20000,
    hookTimeout: 20000,
    // Keep tests deterministic and independent of any developer's local .env
    env: {
      NODE_ENV: "test",
      LOG_LEVEL: "silent",
    },
  },
});
