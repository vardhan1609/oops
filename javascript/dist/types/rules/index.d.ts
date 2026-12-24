/** Bundled rule registry and exports for oops TypeScript/JavaScript package (178 rules). */
import type { RuleDefinition } from "../types.js";
import { devToolRules } from "./devToolRules.js";
import { gitRules } from "./gitRules.js";
import { pkgManagerRules } from "./pkgManagerRules.js";
import { rosRules } from "./rosRules.js";
import { shellAndCoreutilsRules } from "./shellAndCoreutilsRules.js";
export declare const BUNDLED_RULE_DEFINITIONS: readonly RuleDefinition[];
export declare const BUNDLED_RULE_NAMES: readonly string[];
export { devToolRules, gitRules, pkgManagerRules, rosRules, shellAndCoreutilsRules };
