"use strict";
/** CLI argument parser supporting placeholder separation and conflicting flags. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.Parser = void 0;
const constants_js_1 = require("./constants.cjs");
const errors_js_1 = require("./errors.cjs");
const runtime_js_1 = require("./platform/runtime.cjs");
const utils_js_1 = require("./utils.cjs");
class Parser {
    prepareArguments(argv) {
        const idx = argv.indexOf(constants_js_1.ARGUMENT_PLACEHOLDER);
        if (idx !== -1) {
            return [...argv.slice(idx + 1), "--", ...argv.slice(0, idx)];
        }
        if (argv.length > 0 && !argv[0].startsWith("-") && argv[0] !== "--") {
            return ["--", ...argv];
        }
        return argv;
    }
    parse(argv) {
        const args = this.prepareArguments(argv.slice(1));
        const result = {
            version: false,
            alias: null,
            shellLogger: null,
            enableExperimentalInstantMode: false,
            help: false,
            yes: false,
            repeat: false,
            debug: false,
            forceCommand: null,
            command: [],
        };
        let passthrough = false;
        for (let i = 0; i < args.length; i++) {
            const arg = args[i];
            if (passthrough) {
                result.command.push(arg);
                continue;
            }
            if (arg === "--") {
                passthrough = true;
                continue;
            }
            if (arg === "-v" || arg === "--version") {
                result.version = true;
            }
            else if (arg === "-h" || arg === "--help") {
                result.help = true;
            }
            else if (arg === "-d" || arg === "--debug") {
                result.debug = true;
            }
            else if (arg === "-y" || arg === "--yes" || arg === "--yeah" || arg === "--hard") {
                result.yes = true;
            }
            else if (arg === "-r" || arg === "--repeat") {
                result.repeat = true;
            }
            else if (arg === "--enable-experimental-instant-mode") {
                result.enableExperimentalInstantMode = true;
            }
            else if (arg === "-a" || arg === "--alias") {
                const next = args[i + 1];
                if (next && !next.startsWith("-") && next !== "--") {
                    result.alias = next;
                    i++;
                }
                else {
                    result.alias = (0, utils_js_1.getAlias)();
                }
            }
            else if (arg.startsWith("--alias=")) {
                result.alias = arg.slice("--alias=".length) || (0, utils_js_1.getAlias)();
            }
            else if (arg === "-l" || arg === "--shell-logger") {
                result.shellLogger = args[i + 1] ?? null;
                if (args[i + 1] !== undefined)
                    i++;
            }
            else if (arg.startsWith("--shell-logger=")) {
                result.shellLogger = arg.slice("--shell-logger=".length);
            }
            else if (arg === "--force-command") {
                result.forceCommand = args[i + 1] ?? null;
                if (args[i + 1] !== undefined)
                    i++;
            }
            else if (arg.startsWith("--force-command=")) {
                result.forceCommand = arg.slice("--force-command=".length);
            }
            else if (arg.startsWith("-")) {
                throw new errors_js_1.ShellError(`Unrecognized argument: ${arg}`);
            }
            else {
                result.command.push(arg);
            }
        }
        if (result.yes && result.repeat) {
            throw new errors_js_1.ShellError("Arguments -y/--yes and -r/--repeat cannot be used together");
        }
        return result;
    }
    printUsage() {
        (0, runtime_js_1.getRuntime)().writeStderr("usage: oops [-v] [-a [ALIAS]] [-l SHELL_LOGGER] [--enable-experimental-instant-mode] [-h] [-y | -r] [-d] [command ...]\n");
    }
    printHelp() {
        this.printUsage();
        (0, runtime_js_1.getRuntime)().writeStderr([
            "",
            "Magnificent app which corrects your previous console command.",
            "",
            "positional arguments:",
            "  command               command that should be fixed",
            "",
            "options:",
            "  -v, --version         show program's version number and exit",
            "  -a, --alias [ALIAS]   [custom-alias-name] prints alias for current shell (default: oops)",
            "  -l, --shell-logger PATH  log shell output to the file",
            "  --enable-experimental-instant-mode  enable experimental instant mode",
            "  -h, --help            show this help message and exit",
            "  -y, --yes, --yeah, --hard  execute fixed command without confirmation",
            "  -r, --repeat          repeat on failure",
            "  -d, --debug           enable debug output",
            "",
        ].join("\n"));
    }
}
exports.Parser = Parser;
//# sourceMappingURL=parser.js.map