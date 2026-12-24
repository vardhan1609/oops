"use strict";
/** Shell alias emission entrypoint. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAliasScript = getAliasScript;
exports.printAlias = printAlias;
const conf_js_1 = require("../conf.cjs");
const logs_js_1 = require("../logs.cjs");
const index_js_1 = require("../shells/index.cjs");
const utils_js_1 = require("../utils.cjs");
function getAliasScript(knownArgs) {
    const aliasName = knownArgs.alias ?? "oops";
    if (knownArgs.enableExperimentalInstantMode) {
        if (!(0, utils_js_1.which)("script")) {
            (0, logs_js_1.warn)("Instant mode requires `script` app");
        }
        else {
            return index_js_1.shell.instantModeAlias(aliasName);
        }
    }
    return index_js_1.shell.appAlias(aliasName);
}
function printAlias(knownArgs) {
    conf_js_1.settings.init(knownArgs);
    const script = getAliasScript(knownArgs);
    console.log(script);
    return script;
}
//# sourceMappingURL=alias.js.map