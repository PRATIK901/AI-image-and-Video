// Adds NEW shadcn/ui components without touching the ones we already restyled.
// Usage: npm run ui:add -- sheet accordion
//
// What it does:
// 1. Backs up every existing file in src/components/ui.
// 2. Runs shadcn (non-interactive). shadcn may try to overwrite files a new
//    component depends on (e.g. button.tsx), so step 3 puts our versions back.
// 3. Restores the backed-up files, so only brand-new files are kept.
// 4. Points `cn` imports at our helper in src/lib/utils.ts (clsx + tailwind-merge).
// 5. Removes the extra packages shadcn adds that we don't use ("cn", "next-themes").
import { execSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const components = process.argv.slice(2);
if (components.length === 0) {
  console.error("Name at least one component, e.g. npm run ui:add -- sheet");
  process.exit(1);
}

const uiDir = join("src", "components", "ui");
const listFiles = () => readdirSync(uiDir).filter((name) => name.endsWith(".tsx"));

const backup = new Map(listFiles().map((file) => [file, readFileSync(join(uiDir, file), "utf8")]));

execSync(`npx shadcn@latest add ${components.join(" ")} --yes --overwrite`, { stdio: "inherit" });

for (const file of listFiles()) {
  const path = join(uiDir, file);
  const original = backup.get(file);
  if (original !== undefined) {
    writeFileSync(path, original); // keep our restyled version
    continue;
  }
  const code = readFileSync(path, "utf8");
  writeFileSync(path, code.replace(/from ["']cn["']/g, 'from "@/lib/utils"'));
  console.log(`Added ${path}`);
}

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const unwanted = ["cn", "next-themes"].filter((name) => pkg.dependencies?.[name]);
if (unwanted.length > 0) execSync(`npm uninstall ${unwanted.join(" ")}`, { stdio: "inherit" });

console.log("Done. Run npm run format to tidy the new files.");
