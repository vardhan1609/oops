/** CLI argument parser supporting placeholder separation and conflicting flags. */
import { ARGUMENT_PLACEHOLDER } from "./constants.js";
import { ShellError } from "./errors.js";
import { getRuntime } from "./platform/runtime.js";
import { getAlias } from "./utils.js";
export class Parser {
    prepareArguments(argv) {
        const idx = argv.indexOf(ARGUMENT_PLACEHOLDER);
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
                    result.alias = getAlias();
                }
            }
            else if (arg.startsWith("--alias=")) {
                result.alias = arg.slice("--alias=".length) || getAlias();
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
                throw new ShellError(`Unrecognized argument: ${arg}`);
            }
            else {
                result.command.push(arg);
            }
        }
        if (result.yes && result.repeat) {
            throw new ShellError("Arguments -y/--yes and -r/--repeat cannot be used together");
        }
        return result;
    }
    printUsage() {
        getRuntime().writeStderr("usage: oops [-v] [-a [ALIAS]] [-l SHELL_LOGGER] [--enable-experimental-instant-mode] [-h] [-y | -r] [-d] [command ...]\n");
    }
    printHelp() {
        this.printUsage();
        getRuntime().writeStderr([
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
//# sourceMappingURL=parser.js.map