// Checks every environment variable in .env.local and prints a list.
// Usage: npm run env:check
import { checkEnv } from "../src/lib/env.ts";

const results = checkEnv();

for (const { key, ok, note } of results) {
  console.log(`${ok ? "OK     " : "PROBLEM"}  ${key.padEnd(32)} ${note}`);
}

const problems = results.filter((result) => !result.ok).length;
console.log(
  problems === 0
    ? "\nAll environment variables look good."
    : `\n${problems} variable(s) need attention. See .env.example for where to find each one.`,
);
process.exitCode = problems === 0 ? 0 : 1;
