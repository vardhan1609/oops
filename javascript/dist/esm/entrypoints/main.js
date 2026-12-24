/** Primary CLI router. */
import { version as printVersion, warn } from "../logs.js";
import { Parser } from "../parser.js";
import { getRuntime } from "../platform/runtime.js";
import { shell } from "../shells/index.js";
import { printAlias } from "./alias.js";
import { fixCommand } from "./fixCommand.js";
export const VERSION = "1.0.0";
export async function main(argv = process.argv.slice(1)) {
    const parser = new Parser();
    const knownArgs = parser.parse(argv);
    const env = getRuntime().getEnv();
    if (knownArgs.help) {
        parser.printHelp();
        return 0;
    }
    if (knownArgs.version) {
        printVersion(VERSION, process.version, shell.info());
        return 0;
    }
    if (knownArgs.alias) {
        printAlias(knownArgs);
        return 0;
    }
    if (knownArgs.command.length > 0 || "OOPS_HISTORY" in env) {
        return fixCommand(knownArgs);
    }
    if (knownArgs.shellLogger) {
        const rt = getRuntime();
        if (rt.platform === "win32" || rt.isBrowser || !rt.which("script")) {
            warn("Shell logger supports only Linux and macOS (with `script` utility)");
            return 1;
        }
        const res = rt.execSync("script", ["-q", "-f", knownArgs.shellLogger]);
        return res.status ?? 0;
    }
    parser.printUsage();
    return 0;
}
//# sourceMappingURL=main.js.map