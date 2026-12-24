/** Bundled rule registry and exports for oops TypeScript/JavaScript package (178 rules). */
import { devToolRules } from "./devToolRules.js";
import { gitRules } from "./gitRules.js";
import { pkgManagerRules } from "./pkgManagerRules.js";
import { rosRules } from "./rosRules.js";
import { shellAndCoreutilsRules } from "./shellAndCoreutilsRules.js";
export const BUNDLED_RULE_DEFINITIONS = [
    ...gitRules,
    ...pkgManagerRules,
    ...devToolRules,
    ...rosRules,
    ...shellAndCoreutilsRules,
];
export const BUNDLED_RULE_NAMES = BUNDLED_RULE_DEFINITIONS.map((r) => r.name).sort();
export { devToolRules, gitRules, pkgManagerRules, rosRules, shellAndCoreutilsRules };
//# sourceMappingURL=index.js.map