/** Lightweight zero-dependency static hygiene check for TypeScript sources. */

import fs from "node:fs";
import path from "node:path";

const srcDir = path.resolve("src");
const forbiddenPatterns = [
  { name: "eval(", re: /\beval\s*\(/ },
  { name: "new Function", re: /\bnew\s+Function\b/ },
];

let issues = 0;

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (entry.name.endsWith(".ts")) {
      const text = fs.readFileSync(full, "utf8");
      for (const pat of forbiddenPatterns) {
        if (pat.re.test(text)) {
          console.error(`Lint failure in ${full}: forbidden ${pat.name}`);
          issues++;
        }
      }
    }
  }
}

walk(srcDir);
if (issues > 0) process.exit(1);
console.log("Lint check passed with 0 issues.");
