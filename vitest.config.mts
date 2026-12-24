import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Unit tests (npm test). Test files sit next to the code: src/**/*.test.ts, config/*.test.ts.
// End-to-end tests (e2e/) run with Playwright instead: npm run test:e2e.
export default defineConfig({
  resolve: {
    // same shortcuts as tsconfig.json
    alias: {
      "@config": fileURLToPath(new URL("./config", import.meta.url)),
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    include: ["src/**/*.test.ts", "config/**/*.test.ts"],
    environment: "node",
  },
});
