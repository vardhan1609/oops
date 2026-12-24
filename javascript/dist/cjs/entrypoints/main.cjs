"use strict";
/** Primary CLI router. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.VERSION = void 0;
exports.main = main;
const logs_js_1 = require("../logs.cjs");
const parser_js_1 = require("../parser.cjs");
const runtime_js_1 = require("../platform/runtime.cjs");
const index_js_1 = require("../shells/index.cjs");
const alias_js_1 = require("./alias.cjs");
const fixCommand_js_1 = require("./fixCommand.cjs");
exports.VERSION = "1.0.0";
async function main(argv = process.argv.slice(1)) {
    const parser = new parser_js_1.Parser();
    const knownArgs = parser.parse(argv);
    const env = (0, runtime_js_1.getRuntime)().getEnv();
    if (knownArgs.help) {
        parser.printHelp();
        return 0;
    }
    if (knownArgs.version) {
        (0, logs_js_1.version)(exports.VERSION, process.version, index_js_1.shell.info());
        return 0;
    }
    if (knownArgs.alias) {
        (0, alias_js_1.printAlias)(knownArgs);
        return 0;
    }
    if (knownArgs.command.length > 0 || "OOPS_HISTORY" in env) {
        return (0, fixCommand_js_1.fixCommand)(knownArgs);
    }
    if (knownArgs.shellLogger) {
        const rt = (0, runtime_js_1.getRuntime)();
        if (rt.platform === "win32" || rt.isBrowser || !rt.which("script")) {
            (0, logs_js_1.warn)("Shell logger supports only Linux and macOS (with `script` utility)");
            return 1;
        }
        const res = rt.execSync("script", ["-q", "-f", knownArgs.shellLogger]);
        return res.status ?? 0;
    }
    parser.printUsage();
    return 0;
}
//# sourceMappingURL=main.js.map