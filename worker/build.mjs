// Bundles the worker into dist/ (one file per entry, dependencies included), so the Docker
// image needs no node_modules. Shared app files (src/lib, config) are pulled in through the
// "@/..." and "@config/..." shortcuts of the tsconfig files.
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));

await build({
  entryPoints: { index: here("src/index.ts"), sample: here("src/sample.ts") },
  outdir: here("dist"),
  outExtension: { ".js": ".cjs" },
  bundle: true,
  platform: "node",
  target: "node22",
  format: "cjs",
  sourcemap: true,
  // shared app files (../src/lib) import packages (zod) that are installed here, not next to them
  nodePaths: [here("node_modules")],
  logLevel: "info",
});
