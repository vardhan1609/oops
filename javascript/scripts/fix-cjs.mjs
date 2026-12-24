/** Post-build helper converting dist/cjs/*.js -> *.cjs and updating relative specifiers. */

import fs from "node:fs";
import path from "node:path";

const cjsRoot = path.resolve("dist/cjs");

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (entry.name.endsWith(".js")) {
      let code = fs.readFileSync(full, "utf8");
      code = code.replace(/require\("(\.[^"]+)\.js"\)/g, 'require("$1.cjs")');
      const target = full.slice(0, -3) + ".cjs";
      fs.writeFileSync(target, code, "utf8");
      fs.unlinkSync(full);
    }
  }
}

if (fs.existsSync(cjsRoot)) {
  walk(cjsRoot);
}
