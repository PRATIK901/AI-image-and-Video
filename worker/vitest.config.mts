import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Unit tests of the worker (npm test inside /worker): the pure parts of the edit.
export default defineConfig({
  resolve: {
    alias: {
      "@config": fileURLToPath(new URL("../config", import.meta.url)),
      "@": fileURLToPath(new URL("../src", import.meta.url)),
    },
  },
  test: { include: ["src/**/*.test.ts"], environment: "node" },
});
