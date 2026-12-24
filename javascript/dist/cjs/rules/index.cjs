"use strict";
/** Bundled rule registry and exports for oops TypeScript/JavaScript package (178 rules). */
Object.defineProperty(exports, "__esModule", { value: true });
exports.shellAndCoreutilsRules = exports.rosRules = exports.pkgManagerRules = exports.gitRules = exports.devToolRules = exports.BUNDLED_RULE_NAMES = exports.BUNDLED_RULE_DEFINITIONS = void 0;
const devToolRules_js_1 = require("./devToolRules.cjs");
Object.defineProperty(exports, "devToolRules", { enumerable: true, get: function () { return devToolRules_js_1.devToolRules; } });
const gitRules_js_1 = require("./gitRules.cjs");
Object.defineProperty(exports, "gitRules", { enumerable: true, get: function () { return gitRules_js_1.gitRules; } });
const pkgManagerRules_js_1 = require("./pkgManagerRules.cjs");
Object.defineProperty(exports, "pkgManagerRules", { enumerable: true, get: function () { return pkgManagerRules_js_1.pkgManagerRules; } });
const rosRules_js_1 = require("./rosRules.cjs");
Object.defineProperty(exports, "rosRules", { enumerable: true, get: function () { return rosRules_js_1.rosRules; } });
const shellAndCoreutilsRules_js_1 = require("./shellAndCoreutilsRules.cjs");
Object.defineProperty(exports, "shellAndCoreutilsRules", { enumerable: true, get: function () { return shellAndCoreutilsRules_js_1.shellAndCoreutilsRules; } });
exports.BUNDLED_RULE_DEFINITIONS = [
    ...gitRules_js_1.gitRules,
    ...pkgManagerRules_js_1.pkgManagerRules,
    ...devToolRules_js_1.devToolRules,
    ...rosRules_js_1.rosRules,
    ...shellAndCoreutilsRules_js_1.shellAndCoreutilsRules,
];
exports.BUNDLED_RULE_NAMES = exports.BUNDLED_RULE_DEFINITIONS.map((r) => r.name).sort();
//# sourceMappingURL=index.js.map