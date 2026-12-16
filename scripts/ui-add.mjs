// Adds shadcn/ui components and fixes their imports in one step.
// Usage: npm run ui:add -- card dialog
// Why: new shadcn versions import `cn` from a package called "cn", but this project
// uses its own helper in src/lib/utils.ts (clsx + tailwind-merge).
import { execSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const components = process.argv.slice(2);
if (components.length === 0) {
  console.error("Name at least one component, e.g. npm run ui:add -- card");
  process.exit(1);
}

execSync(`npx shadcn@latest add ${components.join(" ")}`, { stdio: "inherit" });

const uiDir = join("src", "components", "ui");
for (const file of readdirSync(uiDir).filter((name) => name.endsWith(".tsx"))) {
  const path = join(uiDir, file);
  const code = readFileSync(path, "utf8");
  const fixed = code.replace(/from ["']cn["']/g, 'from "@/lib/utils"');
  if (fixed !== code) {
    writeFileSync(path, fixed);
    console.log(`Fixed cn import in ${path}`);
  }
}

console.log(
  'Done. If package.json now lists "cn" or "next-themes", run: npm uninstall cn next-themes',
);
