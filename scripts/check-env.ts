// Checks every environment variable and prints a list.
// Usage: npm run env:check        (your computer: .env.local)
//        npm run prod:env-check   (the live site: .env.production.local, plus production rules)
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { checkEnv } from "../src/lib/env.ts";
import { productionProblems } from "../src/lib/production-env.ts";

const production = process.argv.includes("--production");
const results = checkEnv();
for (const { key, ok, note } of results) {
  console.log(`${ok ? "OK     " : "PROBLEM"}  ${key.padEnd(32)} ${note}`);
}
let problems = results.filter((result) => !result.ok).length;

if (production) {
  // .env.local (development) only to spot values copied from it; never printed
  const dev = existsSync(".env.local") ? parseEnv(readFileSync(".env.local", "utf8")) : {};
  const extra = productionProblems(process.env, dev);
  console.log("\nProduction rules:");
  if (extra.length === 0) console.log("OK       everything looks ready for the live site");
  for (const { key, level, message } of extra) {
    console.log(`${level === "error" ? "PROBLEM" : "WARNING"}  ${key.padEnd(32)} ${message}`);
  }
  problems += extra.filter((problem) => problem.level === "error").length;
}

console.log(
  problems === 0
    ? "\nAll environment variables look good."
    : `\n${problems} variable(s) need attention. See .env.example for where to find each one.`,
);
process.exitCode = problems === 0 ? 0 : 1;
