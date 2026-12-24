"use strict";
/** Bundled package-manager rules (32 rules: apt, brew, choco, composer, conda, dnf, gem, nix, npm, omnienv, pacman, pip, yarn, yum). */
Object.defineProperty(exports, "__esModule", { value: true });
exports.pkgManagerRules = void 0;
const runtime_js_1 = require("../platform/runtime.cjs");
const index_js_1 = require("../shells/index.cjs");
const index_js_2 = require("../specific/index.cjs");
const utils_js_1 = require("../utils.cjs");
const _helpers_js_1 = require("./_helpers.cjs");
function aptExecutable(command) {
    const parts = command.scriptParts;
    if (parts.length > 1 && parts[0] === "sudo")
        return parts[1];
    return parts[0] ?? "";
}
const getAptPackage = (0, utils_js_1.memoize)((executable) => {
    if (!executable || (0, runtime_js_1.getRuntime)().isBrowser)
        return null;
    const lines = (0, _helpers_js_1.runCommandLines)([
        "python3",
        "-c",
        "import CommandNotFound, sys; pkgs = CommandNotFound.CommandNotFound().get_packages(sys.argv[1]); print(pkgs[0][0] if pkgs else '')",
        executable,
    ]);
    const pkg = lines[0]?.trim();
    return pkg ? pkg : null;
});
function parseAptOperations(lines) {
    const ops = [];
    let inList = false;
    for (const raw of lines) {
        const line = raw.trim();
        if (inList && line) {
            ops.push(line.split(/\s+/)[0]);
        }
        else if (line.startsWith("Basic commands:") || line.startsWith("Most used commands:")) {
            inList = true;
        }
    }
    return ops;
}
function parseAptGetAndCacheOperations(lines) {
    const ops = [];
    let inList = false;
    for (const raw of lines) {
        const line = raw.trim();
        if (inList) {
            if (!line)
                return ops;
            ops.push(line.split(/\s+/)[0]);
        }
        else if (line.startsWith("Commands:") || line.startsWith("Most used commands:")) {
            inList = true;
        }
    }
    return ops;
}
const BREW_FALLBACK_COMMANDS = [
    "info",
    "home",
    "options",
    "install",
    "uninstall",
    "search",
    "list",
    "update",
    "upgrade",
    "pin",
    "unpin",
    "doctor",
    "create",
    "edit",
    "cask",
];
function getBrewCommands() {
    const rt = (0, runtime_js_1.getRuntime)();
    const prefix = (0, index_js_2.getBrewPathPrefix)();
    if (prefix) {
        try {
            let cmdDir = `${prefix}/Homebrew/Library/Homebrew/cmd`;
            if (!rt.isDir(cmdDir)) {
                const alt = rt.joinPath(prefix, "Library", "Homebrew", "cmd");
                if (rt.isDir(alt))
                    cmdDir = alt;
            }
            const cmds = rt
                .readDir(cmdDir)
                .filter((e) => e.name.endsWith(".rb") || e.name.endsWith(".sh"))
                .map((e) => e.name.slice(0, -3));
            let tapsDir = `${prefix}/Homebrew/Library/Taps`;
            if (!rt.isDir(tapsDir)) {
                const alt = rt.joinPath(prefix, "Library", "Taps");
                if (rt.isDir(alt))
                    tapsDir = alt;
                else
                    return cmds;
            }
            for (const userEntry of rt.readDir(tapsDir).filter((e) => e.isDir)) {
                const userDir = rt.joinPath(tapsDir, userEntry.name);
                for (const tapEntry of rt
                    .readDir(userDir)
                    .filter((e) => e.isDir && e.name.startsWith("homebrew-"))) {
                    const tapCmdDir = rt.joinPath(tapsDir, userEntry.name, tapEntry.name, "cmd");
                    if (rt.isDir(tapCmdDir)) {
                        for (const f of rt.readDir(tapCmdDir)) {
                            if (f.name.startsWith("brew-") && f.name.endsWith(".rb")) {
                                cmds.push(f.name.replace("brew-", "").replace(".rb", ""));
                            }
                        }
                    }
                }
            }
            return cmds;
        }
        catch {
            // Fallback to default core brew subcommands
        }
    }
    return [...BREW_FALLBACK_COMMANDS];
}
function getDnfOperations() {
    const helpText = (0, _helpers_js_1.runCommandLines)(["dnf", "--help"]).join("\n");
    const out = [];
    const re = /^([a-z-]+) +/gm;
    let m;
    while ((m = re.exec(helpText)) !== null) {
        out.push(m[1]);
    }
    return out;
}
function readGemCommands() {
    const out = [];
    for (const line of (0, _helpers_js_1.runCommandLines)(["gem", "help", "commands"])) {
        if (line.startsWith("    ")) {
            const cmd = line.trim().split(" ")[0];
            if (cmd)
                out.push(cmd);
        }
    }
    return out;
}
function getGemCommands() {
    const gemPath = (0, utils_js_1.which)("gem");
    if (gemPath) {
        return (0, utils_js_1.cache)([gemPath], "gem_unknown_command.getAllCommands", readGemCommands)();
    }
    return readGemCommands();
}
function readOmnienvCommands(app) {
    return (0, _helpers_js_1.runCommandLines)([app, "commands"])
        .map((line) => line.trim())
        .filter(Boolean);
}
function readYarnTasks() {
    const out = [];
    let shouldYield = false;
    for (const raw of (0, _helpers_js_1.runCommandLines)(["yarn", "--help"])) {
        const line = raw.trim();
        if (line.includes("Commands:")) {
            shouldYield = true;
            continue;
        }
        if (shouldYield && line.includes("- ")) {
            const last = line.split(" ").at(-1);
            if (last)
                out.push(last);
        }
    }
    return out;
}
function getYarnTasks() {
    const yarnPath = (0, utils_js_1.which)("yarn");
    if (yarnPath) {
        return (0, utils_js_1.cache)([yarnPath], "yarn_command_not_found.getAllTasks", readYarnTasks)();
    }
    return readYarnTasks();
}
function readYumOperations() {
    const lines = (0, _helpers_js_1.runCommandLines)(["yum"]);
    const idx = lines.findIndex((line) => line.startsWith("List of Commands:"));
    if (idx === -1)
        return [];
    const out = [];
    for (const line of lines.slice(idx + 2)) {
        if (!line.trim())
            break;
        const first = line.trim().split(" ")[0];
        if (first)
            out.push(first);
    }
    return out;
}
function getYumOperations() {
    const yumPath = (0, utils_js_1.which)("yum");
    if (yumPath) {
        return (0, utils_js_1.cache)([yumPath], "yum_invalid_operation.getOperations", readYumOperations)();
    }
    return readYumOperations();
}
exports.pkgManagerRules = [
    {
        name: "apt_get",
        enabledByDefault: index_js_2.aptAvailable,
        match: (cmd) => {
            const output = cmd.output ?? "";
            if (output.includes("not found") || output.includes("not installed")) {
                const exe = aptExecutable(cmd);
                return Boolean(exe && !(0, utils_js_1.which)(exe) && getAptPackage(exe));
            }
            return false;
        },
        getNewCommand: (cmd) => {
            const name = getAptPackage(aptExecutable(cmd));
            return index_js_1.shell.and_(`sudo apt-get install ${name}`, cmd.script);
        },
    },
    {
        name: "apt_get_search",
        enabledByDefault: index_js_2.aptAvailable,
        match: (0, utils_js_1.forApp)(["apt-get"], (cmd) => cmd.script.startsWith("apt-get search")),
        getNewCommand: (cmd) => cmd.script.replace(/^apt-get/, "apt-cache"),
    },
    {
        name: "apt_invalid_operation",
        enabledByDefault: index_js_2.aptAvailable,
        match: (0, index_js_2.sudoSupportMatch)((0, utils_js_1.forApp)(["apt", "apt-get", "apt-cache"], (cmd) => (cmd.output ?? "").includes("E: Invalid operation"))),
        getNewCommand: (0, index_js_2.sudoSupportFix)((cmd) => {
            const tokens = (cmd.output ?? "").trim().split(/\s+/);
            const invalidOp = tokens.at(-1) ?? "";
            if (invalidOp === "uninstall") {
                return [cmd.script.replace("uninstall", "remove")];
            }
            const app = cmd.scriptParts[0] ?? "apt";
            const lines = (0, _helpers_js_1.runCommandLines)([app, "--help"]);
            const ops = app === "apt" ? parseAptOperations(lines) : parseAptGetAndCacheOperations(lines);
            return (0, utils_js_1.replaceCommand)(cmd, invalidOp, ops);
        }),
    },
    {
        name: "apt_list_upgradable",
        enabledByDefault: index_js_2.aptAvailable,
        match: (0, index_js_2.sudoSupportMatch)((0, utils_js_1.forApp)(["apt"], (cmd) => (cmd.output ?? "").includes("apt list --upgradable"))),
        getNewCommand: (0, index_js_2.sudoSupportFix)(() => "apt list --upgradable"),
    },
    {
        name: "apt_upgrade",
        enabledByDefault: index_js_2.aptAvailable,
        match: (0, index_js_2.sudoSupportMatch)((0, utils_js_1.forApp)(["apt"], (cmd) => cmd.script === "apt list --upgradable" &&
            (cmd.output ?? "").trim().split("\n").length > 1)),
        getNewCommand: (0, index_js_2.sudoSupportFix)(() => "apt upgrade"),
    },
    {
        name: "brew_cask_dependency",
        enabledByDefault: index_js_2.brewAvailable,
        match: (0, utils_js_1.forApp)(["brew"], (cmd) => cmd.scriptParts.includes("install") &&
            (cmd.output ?? "").includes("brew cask install")),
        getNewCommand: (cmd) => {
            const lines = (cmd.output ?? "")
                .split("\n")
                .map((l) => l.trim())
                .filter((l) => l.startsWith("brew cask install"));
            const caskScript = lines.length > 1 ? index_js_1.shell.and_(...lines) : (lines[0] ?? "");
            return index_js_1.shell.and_(caskScript, cmd.script);
        },
    },
    {
        name: "brew_install",
        enabledByDefault: index_js_2.brewAvailable,
        match: (0, utils_js_1.forApp)(["brew"], (cmd) => {
            const output = cmd.output ?? "";
            return (cmd.script.includes("install") &&
                output.includes("No available formula") &&
                output.includes("Did you mean"));
        }, 2),
        getNewCommand: (cmd) => {
            const m = /Warning: No available formula with the name "(?:[^"]+)". Did you mean (.+)\?/.exec(cmd.output ?? "");
            if (!m)
                return [];
            const suggestions = m[1].replace(/ or /g, ", ").split(", ");
            return suggestions.map((formula) => `brew install ${formula}`);
        },
    },
    {
        name: "brew_link",
        match: (0, utils_js_1.forApp)(["brew"], (cmd) => (cmd.scriptParts[1] === "ln" || cmd.scriptParts[1] === "link") &&
            (cmd.output ?? "").includes("brew link --overwrite --dry-run"), 2),
        getNewCommand: (cmd) => {
            const parts = cmd.scriptParts;
            parts[1] = "link";
            parts.splice(2, 0, "--overwrite", "--dry-run");
            return parts.join(" ");
        },
    },
    {
        name: "brew_reinstall",
        match: (0, utils_js_1.forApp)(["brew"], (cmd) => {
            const output = cmd.output ?? "";
            return (cmd.script.includes("install") &&
                /Warning: (?:.(?!is ))+ is already installed and up-to-date/.test(output) &&
                /To reinstall (?:(?!, ).)+, run `brew reinstall [^`]+`/.test(output));
        }, 2),
        getNewCommand: (cmd) => cmd.script.replace("install", "reinstall"),
    },
    {
        name: "brew_uninstall",
        match: (0, utils_js_1.forApp)(["brew"], (cmd) => (cmd.scriptParts[1] === "uninstall" ||
            cmd.scriptParts[1] === "rm" ||
            cmd.scriptParts[1] === "remove") &&
            (cmd.output ?? "").includes("brew uninstall --force"), 2),
        getNewCommand: (cmd) => {
            const parts = cmd.scriptParts;
            parts[1] = "uninstall";
            parts.splice(2, 0, "--force");
            return parts.join(" ");
        },
    },
    {
        name: "brew_unknown_command",
        enabledByDefault: index_js_2.brewAvailable,
        match: (cmd) => {
            const output = cmd.output ?? "";
            if (cmd.script.includes("brew") && output.includes("Unknown command")) {
                const m = /Error: Unknown command: ([a-z]+)/.exec(output);
                if (m)
                    return Boolean((0, utils_js_1.getClosest)(m[1], getBrewCommands()));
            }
            return false;
        },
        getNewCommand: (cmd) => {
            const m = /Error: Unknown command: ([a-z]+)/.exec(cmd.output ?? "");
            if (!m)
                return [];
            return (0, utils_js_1.replaceCommand)(cmd, m[1], getBrewCommands());
        },
    },
    {
        name: "brew_update_formula",
        match: (0, utils_js_1.forApp)(["brew"], (cmd) => {
            const output = cmd.output ?? "";
            return (cmd.script.includes("update") &&
                output.includes("Error: This command updates brew itself") &&
                output.includes("Use `brew upgrade"));
        }, 2),
        getNewCommand: (cmd) => cmd.script.replace("update", "upgrade"),
    },
    {
        name: "choco_install",
        enabledByDefault: index_js_2.chocoAvailable,
        match: (0, utils_js_1.forApp)(["choco", "cinst"], (cmd) => (cmd.script.startsWith("choco install") || cmd.scriptParts.includes("cinst")) &&
            (cmd.output ?? "").includes("Installing the following packages")),
        getNewCommand: (cmd) => {
            const pkg = (0, index_js_2.getChocoPackageArg)(cmd.scriptParts);
            return pkg ? cmd.script.replace(pkg, `${pkg}.install`) : [];
        },
    },
    {
        name: "composer_not_command",
        match: (0, utils_js_1.forApp)(["composer"], (cmd) => {
            const lower = (cmd.output ?? "").toLowerCase();
            return (lower.includes("did you mean this?") ||
                lower.includes("did you mean one of these?") ||
                (cmd.scriptParts.includes("install") && lower.includes("composer require")));
        }),
        getNewCommand: (cmd) => {
            const output = cmd.output ?? "";
            if (cmd.scriptParts.includes("install") && output.toLowerCase().includes("composer require")) {
                return (0, utils_js_1.replaceArgument)(cmd.script, "install", "require");
            }
            const broken = /Command "([^']*)" is not defined/.exec(output)?.[1] ?? "";
            const suggested = /Did you mean this\?[^\n]*\n\s*([^\n]*)/.exec(output)?.[1] ??
                /Did you mean one of these\?[^\n]*\n\s*([^\n]*)/.exec(output)?.[1] ??
                "";
            return (0, utils_js_1.replaceArgument)(cmd.script, broken, suggested.trim());
        },
    },
    {
        name: "conda_mistype",
        match: (0, utils_js_1.forApp)(["conda"], (cmd) => (cmd.output ?? "").includes("Did you mean 'conda")),
        getNewCommand: (cmd) => {
            const found = Array.from((cmd.output ?? "").matchAll(/'conda ([^']*)'/g)).map((m) => m[1]);
            if (found.length < 2)
                return [];
            return (0, utils_js_1.replaceCommand)(cmd, found[0], [found[1]]);
        },
    },
    {
        name: "dnf_no_such_command",
        enabledByDefault: index_js_2.dnfAvailable,
        match: (0, index_js_2.sudoSupportMatch)((0, utils_js_1.forApp)(["dnf"], (cmd) => (cmd.output ?? "").toLowerCase().includes("no such command"))),
        getNewCommand: (0, index_js_2.sudoSupportFix)((cmd) => {
            const misspelled = /No such command: (.*)\./.exec(cmd.output ?? "")?.[1] ?? "";
            return (0, utils_js_1.replaceCommand)(cmd, misspelled, getDnfOperations());
        }),
    },
    {
        name: "gem_unknown_command",
        match: (0, utils_js_1.forApp)(["gem"], (cmd) => {
            const output = cmd.output ?? "";
            return (output.includes("ERROR:  While executing gem ... (Gem::CommandLineError)") &&
                output.includes("Unknown command"));
        }),
        getNewCommand: (cmd) => {
            const unknown = /Unknown command (.*)$/m.exec(cmd.output ?? "")?.[1] ?? "";
            return (0, utils_js_1.replaceCommand)(cmd, unknown, getGemCommands());
        },
    },
    {
        name: "nixos_cmd_not_found",
        enabledByDefault: index_js_2.nixAvailable,
        match: (cmd) => /nix-env -iA ([^\s]*)/.test(cmd.output ?? ""),
        getNewCommand: (cmd) => {
            const name = /nix-env -iA ([^\s]*)/.exec(cmd.output ?? "")?.[1] ?? "";
            return index_js_1.shell.and_(`nix-env -iA ${name}`, cmd.script);
        },
    },
    {
        name: "npm_missing_script",
        enabledByDefault: index_js_2.npmAvailable,
        match: (0, utils_js_1.forApp)(["npm"], (cmd) => cmd.scriptParts.some((p) => p.startsWith("ru")) &&
            (cmd.output ?? "").includes("npm ERR! missing script: ")),
        getNewCommand: (cmd) => {
            const misspelled = /.*missing script: (.*)\n/.exec(cmd.output ?? "")?.[1] ?? "";
            return (0, utils_js_1.replaceCommand)(cmd, misspelled, (0, index_js_2.getNpmScripts)());
        },
    },
    {
        name: "npm_run_script",
        enabledByDefault: index_js_2.npmAvailable,
        match: (0, utils_js_1.forApp)(["npm"], (cmd) => {
            const parts = cmd.scriptParts;
            return ((cmd.output ?? "").includes("Usage: npm <command>") &&
                !parts.some((p) => p.startsWith("ru")) &&
                parts.length > 1 &&
                (0, index_js_2.getNpmScripts)().includes(parts[1]));
        }),
        getNewCommand: (cmd) => {
            const parts = cmd.scriptParts;
            parts.splice(1, 0, "run-script");
            return parts.join(" ");
        },
    },
    {
        name: "npm_wrong_command",
        enabledByDefault: index_js_2.npmAvailable,
        match: (0, index_js_2.sudoSupportMatch)((0, utils_js_1.forApp)(["npm"], (cmd) => {
            const parts = cmd.scriptParts;
            const wrongCmd = parts.slice(1).find((p) => !p.startsWith("-"));
            return (parts[0] === "npm" &&
                (cmd.output ?? "").includes("where <command> is one of:") &&
                wrongCmd !== undefined);
        })),
        getNewCommand: (cmd) => {
            const output = cmd.output ?? "";
            const npmCommands = [];
            let listing = false;
            for (const line of output.split("\n")) {
                if (line.startsWith("where <command> is one of:")) {
                    listing = true;
                }
                else if (listing) {
                    if (!line)
                        break;
                    for (const item of line.split(", ")) {
                        const trimmed = item.trim();
                        if (trimmed)
                            npmCommands.push(trimmed);
                    }
                }
            }
            const wrong = cmd.scriptParts.slice(1).find((p) => !p.startsWith("-")) ?? "";
            const fixed = (0, utils_js_1.getClosest)(wrong, npmCommands) ?? wrong;
            return (0, utils_js_1.replaceArgument)(cmd.script, wrong, fixed);
        },
    },
    {
        name: "omnienv_no_such_command",
        enabledByDefault: () => ["goenv", "nodenv", "pyenv", "rbenv"].some((a) => Boolean((0, utils_js_1.which)(a))),
        match: (0, utils_js_1.forApp)(["goenv", "nodenv", "pyenv", "rbenv"], (cmd) => (cmd.output ?? "").includes("env: no such command "), 1),
        getNewCommand: (cmd) => {
            const commonTypos = {
                list: ["versions", "install --list"],
                remove: ["uninstall"],
            };
            const broken = /env: no such command ['`]([^']*)'/.exec(cmd.output ?? "")?.[1] ?? "";
            const matched = (commonTypos[broken] ?? []).map((t) => (0, utils_js_1.replaceArgument)(cmd.script, broken, t));
            const app = cmd.scriptParts[0];
            const appPath = (0, utils_js_1.which)(app);
            const appCommands = appPath
                ? (0, utils_js_1.cache)([appPath], `omnienv.${app}.commands`, () => readOmnienvCommands(app))()
                : readOmnienvCommands(app);
            matched.push(...(0, utils_js_1.replaceCommand)(cmd, broken, appCommands));
            return matched;
        },
    },
    {
        name: "pacman",
        enabledByDefault: () => (0, index_js_2.archlinuxEnv)()[0],
        match: (cmd) => (cmd.output ?? "").includes("not found") && (0, index_js_2.getPkgfile)(cmd.script).length > 0,
        getNewCommand: (cmd) => {
            const [, pacmanCmd] = (0, index_js_2.archlinuxEnv)();
            const pm = pacmanCmd ?? "pacman";
            return (0, index_js_2.getPkgfile)(cmd.script).map((pkg) => index_js_1.shell.and_(`${pm} -S ${pkg}`, cmd.script));
        },
    },
    {
        name: "pacman_invalid_option",
        enabledByDefault: () => (0, index_js_2.archlinuxEnv)()[0],
        match: (0, index_js_2.sudoSupportMatch)((0, utils_js_1.forApp)(["pacman"], (cmd) => (cmd.output ?? "").startsWith("error: invalid option '-") &&
            Array.from("surqfdvt").some((opt) => cmd.script.includes(` -${opt}`)))),
        getNewCommand: (cmd) => {
            const opt = / -[dfqrstuv]/.exec(cmd.script)?.[0] ?? "";
            return opt ? cmd.script.replace(opt, opt.toUpperCase()) : cmd.script;
        },
    },
    {
        name: "pacman_not_found",
        enabledByDefault: () => (0, index_js_2.archlinuxEnv)()[0],
        match: (cmd) => {
            const parts = cmd.scriptParts;
            const app = parts[0] ?? "";
            return (parts.length > 0 &&
                (["pacman", "yay", "pikaur", "yaourt"].includes(app) ||
                    (parts[0] === "sudo" && parts[1] === "pacman")) &&
                (cmd.output ?? "").includes("error: target not found:"));
        },
        getNewCommand: (cmd) => {
            const pgr = cmd.scriptParts.at(-1) ?? "";
            return (0, utils_js_1.replaceCommand)(cmd, pgr, (0, index_js_2.getPkgfile)(pgr));
        },
    },
    {
        name: "pip_install",
        match: (0, index_js_2.sudoSupportMatch)((0, utils_js_1.forApp)(["pip"], (cmd) => cmd.script.includes("pip install") &&
            (cmd.output ?? "").includes("Permission denied"))),
        getNewCommand: (cmd) => {
            if (!cmd.script.includes("--user")) {
                return cmd.script.replace(" install ", " install --user ");
            }
            return `sudo ${cmd.script.replace(" --user", "")}`;
        },
    },
    {
        name: "pip_unknown_command",
        match: (0, index_js_2.sudoSupportMatch)((0, utils_js_1.forApp)(["pip", "pip2", "pip3"], (cmd) => {
            const output = cmd.output ?? "";
            return (cmd.script.includes("pip") &&
                output.includes("unknown command") &&
                output.includes("maybe you meant"));
        })),
        getNewCommand: (cmd) => {
            const output = cmd.output ?? "";
            const broken = /ERROR: unknown command "([^"]+)"/.exec(output)?.[1] ?? "";
            const fix = /maybe you meant "([^"]+)"/.exec(output)?.[1] ?? "";
            return (0, utils_js_1.replaceArgument)(cmd.script, broken, fix);
        },
    },
    {
        name: "yarn_alias",
        match: (0, utils_js_1.forApp)(["yarn"], (cmd) => (cmd.output ?? "").includes("Did you mean"), 1),
        getNewCommand: (cmd) => {
            const broken = cmd.scriptParts[1] ?? "";
            const fix = /Did you mean [`"](?:yarn )?([^`"]*)[`"]/.exec(cmd.output ?? "")?.[1] ?? "";
            return (0, utils_js_1.replaceArgument)(cmd.script, broken, fix);
        },
    },
    {
        name: "yarn_command_not_found",
        match: (0, utils_js_1.forApp)(["yarn"], (cmd) => /error Command "(.*)" not found\./.test(cmd.output ?? "")),
        getNewCommand: (cmd) => {
            const npmCommands = { require: "add" };
            const misspelled = /error Command "(.*)" not found\./.exec(cmd.output ?? "")?.[1] ?? "";
            if (misspelled in npmCommands) {
                return (0, utils_js_1.replaceArgument)(cmd.script, misspelled, npmCommands[misspelled]);
            }
            return (0, utils_js_1.replaceCommand)(cmd, misspelled, getYarnTasks());
        },
    },
    {
        name: "yarn_command_replaced",
        match: (0, utils_js_1.forApp)(["yarn"], (cmd) => /Run "(.*)" instead/.test(cmd.output ?? ""), 1),
        getNewCommand: (cmd) => /Run "(.*)" instead/.exec(cmd.output ?? "")?.[1] ?? "",
    },
    {
        name: "yarn_help",
        match: (0, utils_js_1.forApp)(["yarn"], (cmd) => cmd.scriptParts[1] === "help" &&
            (cmd.output ?? "").includes("for documentation about this command."), 2),
        getNewCommand: (cmd) => {
            const url = /Visit ([^ ]*) for documentation about this command\./.exec(cmd.output ?? "")?.[1] ?? "";
            return (0, runtime_js_1.getRuntime)().openCommand(url);
        },
    },
    {
        name: "yum_invalid_operation",
        enabledByDefault: index_js_2.yumAvailable,
        match: (0, index_js_2.sudoSupportMatch)((0, utils_js_1.forApp)(["yum"], (cmd) => (cmd.output ?? "").includes("No such command: "))),
        getNewCommand: (0, index_js_2.sudoSupportFix)((cmd) => {
            const invalidOp = cmd.scriptParts[1] ?? "";
            if (invalidOp === "uninstall") {
                return [cmd.script.replace("uninstall", "remove")];
            }
            return (0, utils_js_1.replaceCommand)(cmd, invalidOp, getYumOperations());
        }),
    },
];
//# sourceMappingURL=pkgManagerRules.js.map