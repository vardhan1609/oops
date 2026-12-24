"use strict";
/** Bundled developer-tool, compiler, language, and cloud CLI rules (40 rules). */
Object.defineProperty(exports, "__esModule", { value: true });
exports.devToolRules = void 0;
const runtime_js_1 = require("../platform/runtime.cjs");
const index_js_1 = require("../shells/index.cjs");
const index_js_2 = require("../specific/index.cjs");
const utils_js_1 = require("../utils.cjs");
const _helpers_js_1 = require("./_helpers.cjs");
const ADB_COMMANDS = [
    "backup",
    "bugreport",
    "connect",
    "devices",
    "disable-verity",
    "disconnect",
    "enable-verity",
    "emu",
    "forward",
    "get-devpath",
    "get-serialno",
    "get-state",
    "install",
    "install-multiple",
    "jdwp",
    "keygen",
    "kill-server",
    "logcat",
    "pull",
    "push",
    "reboot",
    "reconnect",
    "restore",
    "reverse",
    "root",
    "run-as",
    "shell",
    "sideload",
    "start-server",
    "sync",
    "tcpip",
    "uninstall",
    "unroot",
    "usb",
    "wait-for",
];
function parseDockerSection(lines, startsWith) {
    const idx = lines.findIndex((line) => line.startsWith(startsWith));
    if (idx === -1)
        return [];
    const out = [];
    for (const line of lines.slice(idx + 1)) {
        if (!line.trim())
            break;
        const first = line.trim().split(" ")[0];
        if (first)
            out.push(first);
    }
    return out;
}
function readDockerCommands() {
    const lines = (0, _helpers_js_1.runCommandLines)(["docker"]).map((l) => `${l}\n`);
    const mgmt = lines.includes("Management Commands:\n")
        ? parseDockerSection(lines, "Management Commands:")
        : [];
    const regular = parseDockerSection(lines, "Commands:");
    return [...mgmt, ...regular];
}
function getDockerCommands() {
    const dockerPath = (0, utils_js_1.which)("docker");
    if (dockerPath) {
        return (0, utils_js_1.cache)([dockerPath], "docker_not_command.getDockerCommands", readDockerCommands)();
    }
    return readDockerCommands();
}
function getBetween(content, start, end) {
    const out = [];
    let shouldYield = false;
    for (const line of content.split("\n")) {
        if (line.includes(start)) {
            shouldYield = true;
            continue;
        }
        if (end && line.includes(end)) {
            return out;
        }
        if (shouldYield && line) {
            const first = line.trim().split(" ")[0];
            if (first)
                out.push(first);
        }
    }
    return out;
}
function readGoCommands() {
    const lines = (0, _helpers_js_1.runCommandLines)(["go"], { useStderr: true }).map((l) => l.trim());
    const idx = lines.indexOf("The commands are:");
    if (idx === -1)
        return [];
    const out = [];
    for (const line of lines.slice(idx + 2)) {
        if (!line)
            break;
        const first = line.split(" ")[0];
        if (first)
            out.push(first);
    }
    return out;
}
function getGoCommands() {
    const goPath = (0, utils_js_1.which)("go");
    if (goPath) {
        return (0, utils_js_1.cache)([goPath], "go_unknown_command.getGolangCommands", readGoCommands)();
    }
    return readGoCommands();
}
function getGradleTasks(gradle) {
    const out = [];
    let shouldYield = false;
    for (const raw of (0, _helpers_js_1.runCommandLines)([gradle, "tasks"])) {
        const line = raw.trim();
        if (line.startsWith("----")) {
            shouldYield = true;
            continue;
        }
        if (!line) {
            shouldYield = false;
            continue;
        }
        if (shouldYield && !line.startsWith("All tasks runnable from root project")) {
            const first = line.split(" ")[0];
            if (first)
                out.push(first);
        }
    }
    return out;
}
const getGruntTasks = (0, utils_js_1.cache)(["Gruntfile.js"], "grunt_task_not_found.getAllTasks", () => {
    const out = [];
    let shouldYield = false;
    for (const raw of (0, _helpers_js_1.runCommandLines)(["grunt", "--help"])) {
        const line = raw.trim();
        if (line.includes("Available tasks")) {
            shouldYield = true;
            continue;
        }
        if (shouldYield && !line)
            return out;
        if (line.includes("  ")) {
            const first = line.split(" ")[0];
            if (first)
                out.push(first);
        }
    }
    return out;
});
const getGulpTasks = (0, utils_js_1.cache)(["gulpfile.js"], "gulp_not_task.getGulpTasks", () => {
    return (0, _helpers_js_1.runCommandLines)(["gulp", "--tasks-simple"]).filter(Boolean);
});
const getReactNativeCommands = (0, utils_js_1.cache)(["package.json"], "react_native.getCommands", () => {
    const out = [];
    let shouldYield = false;
    for (const raw of (0, _helpers_js_1.runCommandLines)(["react-native", "--help"])) {
        const line = raw.trim();
        if (!line)
            continue;
        if (line.includes("Commands:")) {
            shouldYield = true;
            continue;
        }
        if (shouldYield) {
            const first = line.split(" ")[0];
            if (first)
                out.push(first);
        }
    }
    return out;
});
const getWorkonEnvironments = (0, utils_js_1.memoize)(() => {
    const rt = (0, runtime_js_1.getRuntime)();
    const root = rt.joinPath(rt.homedir(), ".virtualenvs");
    if (!rt.isDir(root))
        return [];
    try {
        return rt
            .readDir(root)
            .filter((entry) => entry.isDir)
            .map((entry) => entry.name);
    }
    catch {
        return [];
    }
});
const TERRAFORM_INIT_MARKERS = [
    "this module is not yet installed",
    "initialization required",
    "required plugins are not installed",
    "could not load plugin",
    "backend initialization required",
];
const TERRAFORM_UPGRADE_MARKERS = [
    "inconsistent dependency lock file",
    "to update the locked dependency",
];
const TF_STATE_SUBCOMMANDS = ["list", "show", "mv", "rm", "pull", "push", "replace-provider"];
const TF_STATE_ALIASES = {
    ls: "list",
    move: "mv",
    remove: "rm",
    del: "rm",
    shw: "show",
};
const TF_WORKSPACE_SUBCOMMANDS = ["list", "show", "new", "select", "delete"];
const TF_WORKSPACE_ALIASES = {
    ls: "list",
    create: "new",
    switch: "select",
    use: "select",
    rm: "delete",
    remove: "delete",
    del: "delete",
};
const TF_SUBCOMMAND_ERR_HINTS = [
    "unknown command",
    "invalid subcommand",
    "usage: terraform",
    "has no command",
    "too many command line arguments",
];
const TF_BARE_FLAGS = [
    "auto-approve",
    "recursive",
    "destroy",
    "json",
    "upgrade",
    "reconfigure",
    "migrate-state",
];
const TF_KV_PREFIXES = ["var=", "var-file=", "out="];
const TF_FLAG_ERR_HINTS = ["too many command line arguments", "usage: terraform", "expected"];
function findTfUnprefixedFlag(parts) {
    for (const tok of parts.slice(2)) {
        if (TF_BARE_FLAGS.includes(tok) || TF_KV_PREFIXES.some((p) => tok.startsWith(p))) {
            return tok;
        }
    }
    return null;
}
exports.devToolRules = [
    {
        name: "adb_unknown_command",
        match: (cmd) => (0, utils_js_1.isApp)(cmd, ["adb"]) && (cmd.output ?? "").startsWith("Android Debug Bridge version"),
        getNewCommand: (cmd) => {
            const parts = cmd.scriptParts;
            for (let idx = 0; idx < parts.length - 1; idx++) {
                const arg = parts[idx + 1];
                const prev = parts[idx];
                if (arg && arg[0] !== "-" && !["-s", "-H", "-P", "-L"].includes(prev)) {
                    const adbCmd = (0, utils_js_1.getClosest)(arg, ADB_COMMANDS);
                    if (adbCmd)
                        return (0, utils_js_1.replaceArgument)(cmd.script, arg, adbCmd);
                }
            }
            return null;
        },
    },
    {
        name: "aws_cli",
        match: (0, utils_js_1.forApp)(["aws"], (cmd) => {
            const output = cmd.output ?? "";
            return output.includes("usage:") && output.includes("maybe you meant:");
        }),
        getNewCommand: (cmd) => {
            const output = cmd.output ?? "";
            const mistake = /Invalid choice: '(.*)', maybe you meant:/.exec(output)?.[1];
            if (!mistake)
                return [];
            const options = Array.from(output.matchAll(/^\s*\*\s(.*)$/gm)).map((m) => m[1]);
            return options.map((opt) => (0, utils_js_1.replaceArgument)(cmd.script, mistake, opt));
        },
    },
    {
        name: "az_cli",
        match: (0, utils_js_1.forApp)(["az"], (cmd) => {
            const output = cmd.output ?? "";
            return output.includes("is not in the") && output.includes("command group");
        }),
        getNewCommand: (cmd) => {
            const output = cmd.output ?? "";
            const mistake = /az.*: '(.*)' is not in the '.*' command group\./.exec(output)?.[1];
            if (!mistake)
                return [];
            const options = Array.from(output.matchAll(/^The most similar choice to '.*' is:\n\s*(.*)$/gm)).map((m) => m[1]);
            return options.map((opt) => (0, utils_js_1.replaceArgument)(cmd.script, mistake, opt));
        },
    },
    {
        name: "cargo",
        match: (cmd) => cmd.script === "cargo",
        getNewCommand: () => "cargo build",
    },
    {
        name: "cargo_no_command",
        match: (0, utils_js_1.forApp)(["cargo"], (cmd) => {
            const output = cmd.output ?? "";
            return output.toLowerCase().includes("no such subcommand") && output.includes("Did you mean");
        }, 1),
        getNewCommand: (cmd) => {
            const broken = cmd.scriptParts[1] ?? "";
            const fix = /Did you mean `([^`]*)`/.exec(cmd.output ?? "")?.[1] ?? "";
            return (0, utils_js_1.replaceArgument)(cmd.script, broken, fix);
        },
    },
    {
        name: "cpp11",
        match: (0, utils_js_1.forApp)(["g++", "clang++"], (cmd) => {
            const output = cmd.output ?? "";
            return (output.includes("This file requires compiler and library support for the ISO C++ 2011 standard.") || output.includes("-Wc++11-extensions"));
        }),
        getNewCommand: (cmd) => `${cmd.script} -std=c++11`,
    },
    {
        name: "django_south_ghost",
        match: (cmd) => cmd.script.includes("manage.py") &&
            cmd.script.includes("migrate") &&
            (cmd.output ?? "").includes("or pass --delete-ghost-migrations"),
        getNewCommand: (cmd) => `${cmd.script} --delete-ghost-migrations`,
    },
    {
        name: "django_south_merge",
        match: (cmd) => cmd.script.includes("manage.py") &&
            cmd.script.includes("migrate") &&
            (cmd.output ?? "").includes("--merge: will just attempt the migration"),
        getNewCommand: (cmd) => `${cmd.script} --merge`,
    },
    {
        name: "docker_image_being_used_by_container",
        match: (0, utils_js_1.forApp)(["docker"], (cmd) => (cmd.output ?? "").includes("image is being used by running container")),
        getNewCommand: (cmd) => {
            const containerId = (cmd.output ?? "").trim().split(" ").at(-1) ?? "";
            return index_js_1.shell.and_(`docker container rm -f ${containerId}`, cmd.script);
        },
    },
    {
        name: "docker_login",
        match: (0, utils_js_1.forApp)(["docker"], (cmd) => {
            const output = cmd.output ?? "";
            return (cmd.script.includes("docker") &&
                output.includes("access denied") &&
                output.includes("may require 'docker login'"));
        }),
        getNewCommand: (cmd) => index_js_1.shell.and_("docker login", cmd.script),
    },
    {
        name: "docker_not_command",
        match: (0, index_js_2.sudoSupportMatch)((0, utils_js_1.forApp)(["docker"], (cmd) => {
            const output = cmd.output ?? "";
            return output.includes("is not a docker command") || output.includes("Usage:\tdocker");
        })),
        getNewCommand: (0, index_js_2.sudoSupportFix)((cmd) => {
            const output = cmd.output ?? "";
            if (output.includes("Usage:") && cmd.scriptParts.length > 2) {
                const subcommands = parseDockerSection(output.split("\n"), "Commands:");
                return (0, utils_js_1.replaceCommand)(cmd, cmd.scriptParts[2], subcommands);
            }
            const wrong = /docker: '(\w+)' is not a docker command\./.exec(output)?.[1] ?? "";
            return (0, utils_js_1.replaceCommand)(cmd, wrong, getDockerCommands());
        }),
    },
    {
        name: "fab_command_not_found",
        match: (0, utils_js_1.forApp)(["fab"], (cmd) => (cmd.output ?? "").includes("Warning: Command(s) not found:")),
        getNewCommand: (cmd) => {
            const output = cmd.output ?? "";
            const notFound = getBetween(output, "Warning: Command(s) not found:", "Available commands:");
            const possible = getBetween(output, "Available commands:");
            let script = cmd.script;
            for (const nf of notFound) {
                const fix = (0, utils_js_1.getClosest)(nf, possible);
                if (fix)
                    script = script.replace(` ${nf}`, ` ${fix}`);
            }
            return script;
        },
    },
    {
        name: "go_run",
        match: (0, utils_js_1.forApp)(["go"], (cmd) => cmd.script.startsWith("go run ") && !cmd.script.endsWith(".go")),
        getNewCommand: (cmd) => `${cmd.script}.go`,
    },
    {
        name: "go_unknown_command",
        match: (0, utils_js_1.forApp)(["go"], (cmd) => (cmd.output ?? "").includes("unknown command")),
        getNewCommand: (cmd) => {
            const broken = cmd.scriptParts[1] ?? "";
            const closest = (0, utils_js_1.getClosest)(broken, getGoCommands()) ?? "";
            return (0, utils_js_1.replaceArgument)(cmd.script, broken, closest);
        },
    },
    {
        name: "gradle_no_task",
        match: (0, utils_js_1.forApp)(["gradle", "gradlew"], (cmd) => /Task '(.*)' (is ambiguous|not found)/.test(cmd.output ?? "")),
        getNewCommand: (cmd) => {
            const wrongTask = /Task '(.*)' (is ambiguous|not found)/.exec(cmd.output ?? "")?.[1] ?? "";
            const tasks = getGradleTasks(cmd.scriptParts[0] ?? "gradle");
            return (0, utils_js_1.replaceCommand)(cmd, wrongTask, tasks);
        },
    },
    {
        name: "gradle_wrapper",
        match: (0, utils_js_1.forApp)(["gradle"], (cmd) => !(0, utils_js_1.which)(cmd.scriptParts[0]) &&
            (cmd.output ?? "").includes("not found") &&
            (0, runtime_js_1.getRuntime)().isFile("gradlew")),
        getNewCommand: (cmd) => `./gradlew ${cmd.scriptParts.slice(1).join(" ")}`,
    },
    {
        name: "grunt_task_not_found",
        match: (0, utils_js_1.forApp)(["grunt"], (cmd) => /Warning: Task "(.*)" not found\./.test(cmd.output ?? "")),
        getNewCommand: (cmd) => {
            const raw = /Warning: Task "(.*)" not found\./.exec(cmd.output ?? "")?.[1] ?? "";
            const misspelled = raw.split(":")[0] ?? "";
            const fixed = (0, utils_js_1.getClosest)(misspelled, getGruntTasks()) ?? "";
            return cmd.script.replace(` ${misspelled}`, ` ${fixed}`);
        },
    },
    {
        name: "gulp_not_task",
        match: (0, utils_js_1.forApp)(["gulp"], (cmd) => (cmd.output ?? "").includes("is not in your gulpfile")),
        getNewCommand: (cmd) => {
            const wrong = /Task '(\w+)' is not in your gulpfile/.exec(cmd.output ?? "")?.[1] ?? "";
            return (0, utils_js_1.replaceCommand)(cmd, wrong, getGulpTasks());
        },
    },
    {
        name: "heroku_multiple_apps",
        match: (0, utils_js_1.forApp)(["heroku"], (cmd) => (cmd.output ?? "").includes("https://devcenter.heroku.com/articles/multiple-environments")),
        getNewCommand: (cmd) => {
            const apps = Array.from((cmd.output ?? "").matchAll(/([^ ]*) \([^)]*\)/g)).map((m) => m[1]);
            return apps.map((app) => `${cmd.script} --app ${app}`);
        },
    },
    {
        name: "heroku_not_command",
        match: (0, utils_js_1.forApp)(["heroku"], (cmd) => (cmd.output ?? "").includes("Run heroku _ to run")),
        getNewCommand: (cmd) => /Run heroku _ to run ([^.]*)/.exec(cmd.output ?? "")?.[1] ?? "",
    },
    {
        name: "hostscli",
        match: (0, index_js_2.sudoSupportMatch)((0, utils_js_1.forApp)(["hostscli"], (cmd) => {
            const output = cmd.output ?? "";
            return (output.includes("Error: No such command") ||
                output.includes("hostscli.errors.WebsiteImportError"));
        })),
        getNewCommand: (0, index_js_2.sudoSupportFix)((cmd) => {
            const output = cmd.output ?? "";
            if (output.includes("hostscli.errors.WebsiteImportError")) {
                return ["hostscli websites"];
            }
            const misspelled = /Error: No such command ".*"/.exec(output)?.[0] ?? "";
            return (0, utils_js_1.replaceCommand)(cmd, misspelled, [
                "block",
                "unblock",
                "websites",
                "block_all",
                "unblock_all",
            ]);
        }),
    },
    {
        name: "java",
        match: (0, utils_js_1.forApp)(["java"], (cmd) => cmd.script.endsWith(".java")),
        getNewCommand: (cmd) => cmd.script.slice(0, -5),
    },
    {
        name: "javac",
        match: (0, utils_js_1.forApp)(["javac"], (cmd) => !cmd.script.endsWith(".java")),
        getNewCommand: (cmd) => `${cmd.script}.java`,
    },
    {
        name: "lein_not_task",
        match: (0, index_js_2.sudoSupportMatch)((0, utils_js_1.forApp)(["lein"], (cmd) => {
            const output = cmd.output ?? "";
            return (cmd.script.startsWith("lein") &&
                output.includes("is not a task. See 'lein help'") &&
                output.includes("Did you mean this?"));
        })),
        getNewCommand: (0, index_js_2.sudoSupportFix)((cmd) => {
            const output = cmd.output ?? "";
            const broken = /'([^']*)' is not a task/.exec(output)?.[1] ?? "";
            const newCmds = (0, utils_js_1.getAllMatchedCommands)(output, "Did you mean this?");
            return (0, utils_js_1.replaceCommand)(cmd, broken, newCmds);
        }),
    },
    {
        name: "mvn_no_command",
        match: (0, utils_js_1.forApp)(["mvn"], (cmd) => (cmd.output ?? "").includes("No goals have been specified for this build")),
        getNewCommand: (cmd) => [`${cmd.script} clean package`, `${cmd.script} clean install`],
    },
    {
        name: "mvn_unknown_lifecycle_phase",
        match: (0, utils_js_1.forApp)(["mvn"], (cmd) => {
            const output = cmd.output ?? "";
            return (/\[ERROR\] Unknown lifecycle phase "(.+)"/.test(output) &&
                /Available lifecycle phases are: (.+) -> \[Help 1\]/.test(output));
        }),
        getNewCommand: (cmd) => {
            const output = cmd.output ?? "";
            const failed = /\[ERROR\] Unknown lifecycle phase "(.+)"/.exec(output)?.[1];
            const available = /Available lifecycle phases are: (.+) -> \[Help 1\]/.exec(output)?.[1];
            if (!failed || !available)
                return [];
            const selected = (0, utils_js_1.getCloseMatches)(failed, available.split(", "));
            return (0, utils_js_1.replaceCommand)(cmd, failed, selected);
        },
    },
    {
        name: "php_s",
        match: (0, utils_js_1.forApp)(["php"], (cmd) => {
            const parts = cmd.scriptParts;
            return parts.includes("-s") && parts.at(-1) !== "-s";
        }, 2),
        getNewCommand: (cmd) => (0, utils_js_1.replaceArgument)(cmd.script, "-s", "-S"),
    },
    {
        name: "python_command",
        match: (0, index_js_2.sudoSupportMatch)((cmd) => {
            const parts = cmd.scriptParts;
            const output = cmd.output ?? "";
            return (parts.length > 0 &&
                parts[0].endsWith(".py") &&
                (output.includes("Permission denied") || output.includes("command not found")));
        }),
        getNewCommand: (0, index_js_2.sudoSupportFix)((cmd) => `python ${cmd.script}`),
    },
    {
        name: "python_execute",
        match: (0, utils_js_1.forApp)(["python"], (cmd) => !cmd.script.endsWith(".py")),
        getNewCommand: (cmd) => `${cmd.script}.py`,
    },
    {
        name: "python_module_error",
        match: (cmd) => (cmd.output ?? "").includes("ModuleNotFoundError: No module named '"),
        getNewCommand: (cmd) => {
            const missingModule = /ModuleNotFoundError: No module named '([^']+)'/.exec(cmd.output ?? "")?.[1] ?? "";
            return index_js_1.shell.and_(`pip install ${missingModule}`, cmd.script);
        },
    },
    {
        name: "rails_migrations_pending",
        match: (cmd) => (cmd.output ?? "").includes("Migrations are pending. To resolve this issue, run:"),
        getNewCommand: (cmd) => {
            const suggestion = /To resolve this issue, run:\s+(.*?)\n/.exec(cmd.output ?? "")?.[1] ?? "";
            return index_js_1.shell.and_(suggestion, cmd.script);
        },
    },
    {
        name: "react_native_command_unrecognized",
        match: (0, utils_js_1.forApp)(["react-native"], (cmd) => /Unrecognized command '.*'/.test(cmd.output ?? "")),
        getNewCommand: (cmd) => {
            const misspelled = /Unrecognized command '(.*)'/.exec(cmd.output ?? "")?.[1] ?? "";
            return (0, utils_js_1.replaceCommand)(cmd, misspelled, getReactNativeCommands());
        },
    },
    {
        name: "terraform_init",
        match: (0, utils_js_1.forApp)(["terraform"], (cmd) => {
            const lower = (cmd.output ?? "").toLowerCase();
            return (TERRAFORM_INIT_MARKERS.some((m) => lower.includes(m)) ||
                TERRAFORM_UPGRADE_MARKERS.some((m) => lower.includes(m)));
        }),
        getNewCommand: (cmd) => {
            const lower = (cmd.output ?? "").toLowerCase();
            if (TERRAFORM_UPGRADE_MARKERS.some((m) => lower.includes(m))) {
                return index_js_1.shell.and_("terraform init -upgrade", cmd.script);
            }
            return index_js_1.shell.and_("terraform init", cmd.script);
        },
    },
    {
        name: "terraform_force_unlock",
        match: (0, utils_js_1.forApp)(["terraform"], (cmd) => {
            const output = cmd.output ?? "";
            return (output.toLowerCase().includes("error acquiring the state lock") &&
                /^\s*ID:\s+([0-9a-fA-F-]+)\s*$/m.test(output));
        }),
        getNewCommand: (cmd) => {
            const m = /^\s*ID:\s+([0-9a-fA-F-]+)\s*$/m.exec(cmd.output ?? "");
            if (!m)
                return [];
            const lockId = m[1];
            return [
                index_js_1.shell.and_(`terraform force-unlock ${lockId}`, cmd.script),
                index_js_1.shell.and_(`terraform force-unlock -force ${lockId}`, cmd.script),
            ];
        },
    },
    {
        name: "terraform_workspace",
        match: (0, utils_js_1.forApp)(["terraform"], (cmd) => {
            const output = cmd.output ?? "";
            return (/Workspace "([^"]+)" does not exist/.test(output) ||
                /Workspace "([^"]+)" already exists/.test(output));
        }),
        getNewCommand: (cmd) => {
            const output = cmd.output ?? "";
            const missing = /Workspace "([^"]+)" does not exist/.exec(output);
            if (missing)
                return `terraform workspace new ${missing[1]}`;
            const exists = /Workspace "([^"]+)" already exists/.exec(output);
            if (exists)
                return `terraform workspace select ${exists[1]}`;
            return cmd.script;
        },
    },
    {
        name: "terraform_subcommand",
        match: (0, utils_js_1.forApp)(["terraform"], (cmd) => {
            const parts = cmd.scriptParts;
            const lower = (cmd.output ?? "").toLowerCase();
            if (!TF_SUBCOMMAND_ERR_HINTS.some((h) => lower.includes(h)))
                return false;
            if (parts[1] === "-v" || parts[1] === "ver")
                return true;
            if (parts.length >= 3 && parts[1] === "state" && !TF_STATE_SUBCOMMANDS.includes(parts[2])) {
                return true;
            }
            if (parts.length >= 3 &&
                parts[1] === "workspace" &&
                !TF_WORKSPACE_SUBCOMMANDS.includes(parts[2])) {
                return true;
            }
            return false;
        }, 2),
        getNewCommand: (cmd) => {
            const parts = cmd.scriptParts;
            if (parts[1] === "-v")
                return (0, utils_js_1.replaceArgument)(cmd.script, "-v", "-version");
            if (parts[1] === "ver")
                return (0, utils_js_1.replaceArgument)(cmd.script, "ver", "version");
            const sub = parts[2] ?? "";
            if (parts[1] === "state") {
                if (sub in TF_STATE_ALIASES) {
                    return [(0, utils_js_1.replaceArgument)(cmd.script, sub, TF_STATE_ALIASES[sub])];
                }
                return (0, utils_js_1.replaceCommand)(cmd, sub, TF_STATE_SUBCOMMANDS);
            }
            if (parts[1] === "workspace") {
                if (sub in TF_WORKSPACE_ALIASES) {
                    return [(0, utils_js_1.replaceArgument)(cmd.script, sub, TF_WORKSPACE_ALIASES[sub])];
                }
                return (0, utils_js_1.replaceCommand)(cmd, sub, TF_WORKSPACE_SUBCOMMANDS);
            }
            return [];
        },
    },
    {
        name: "terraform_fmt_and_flags",
        match: (0, utils_js_1.forApp)(["terraform"], (cmd) => {
            const parts = cmd.scriptParts;
            const output = cmd.output ?? "";
            const lower = output.toLowerCase();
            if (parts.slice(1).includes("fmt") &&
                parts.slice(1).includes("-check") &&
                output.split(/\r?\n/).some((line) => line.trim().endsWith(".tf"))) {
                return true;
            }
            return (TF_FLAG_ERR_HINTS.some((h) => lower.includes(h)) &&
                findTfUnprefixedFlag(parts) !== null);
        }, 2),
        getNewCommand: (cmd) => {
            const parts = cmd.scriptParts;
            const output = cmd.output ?? "";
            if (parts.slice(1).includes("fmt") &&
                parts.slice(1).includes("-check") &&
                output.split(/\r?\n/).some((line) => line.trim().endsWith(".tf"))) {
                return ["terraform fmt", "terraform fmt -recursive"];
            }
            const tok = findTfUnprefixedFlag(parts);
            return tok ? (0, utils_js_1.replaceArgument)(cmd.script, tok, `-${tok}`) : [];
        },
    },
    {
        name: "terraform_no_command",
        match: (0, utils_js_1.forApp)(["terraform"], (cmd) => {
            const output = cmd.output ?? "";
            return (/Terraform has no command named "([^"]+)"\./.test(output) &&
                /Did you mean "([^"]+)"\?/.test(output));
        }),
        getNewCommand: (cmd) => {
            const output = cmd.output ?? "";
            const mistake = /Terraform has no command named "([^"]+)"\./.exec(output)?.[1] ?? "";
            const fix = /Did you mean "([^"]+)"\?/.exec(output)?.[1] ?? "";
            return cmd.script.replace(mistake, fix);
        },
    },
    {
        name: "test.py",
        priority: 900,
        match: (cmd) => cmd.script === "test.py" && (cmd.output ?? "").includes("not found"),
        getNewCommand: () => "pytest",
    },
    {
        name: "tmux",
        match: (0, utils_js_1.forApp)(["tmux"], (cmd) => {
            const output = cmd.output ?? "";
            return output.includes("ambiguous command:") && output.includes("could be:");
        }),
        getNewCommand: (cmd) => {
            const m = /^ambiguous command: (.*), could be: (.*)/.exec(cmd.output ?? "");
            if (!m)
                return [];
            const oldCmd = m[1];
            const suggestions = m[2].split(",").map((c) => c.trim());
            return (0, utils_js_1.replaceCommand)(cmd, oldCmd, suggestions);
        },
    },
    {
        name: "tsuru_login",
        match: (0, utils_js_1.forApp)(["tsuru"], (cmd) => {
            const output = cmd.output ?? "";
            return output.includes("not authenticated") && output.includes("session has expired");
        }),
        getNewCommand: (cmd) => index_js_1.shell.and_("tsuru login", cmd.script),
    },
    {
        name: "tsuru_not_command",
        match: (0, utils_js_1.forApp)(["tsuru"], (cmd) => {
            const output = cmd.output ?? "";
            return (output.includes(' is not a tsuru command. See "tsuru help".') &&
                output.includes("\nDid you mean?\n\t"));
        }),
        getNewCommand: (cmd) => {
            const output = cmd.output ?? "";
            const broken = /tsuru: "([^"]*)" is not a tsuru command/.exec(output)?.[1] ?? "";
            return (0, utils_js_1.replaceCommand)(cmd, broken, (0, utils_js_1.getAllMatchedCommands)(output));
        },
    },
    {
        name: "vagrant_up",
        match: (0, utils_js_1.forApp)(["vagrant"], (cmd) => (cmd.output ?? "").toLowerCase().includes("run `vagrant up`")),
        getNewCommand: (cmd) => {
            const parts = cmd.scriptParts;
            const machine = parts.length >= 3 ? parts[2] : null;
            const startAll = index_js_1.shell.and_("vagrant up", cmd.script);
            if (machine === null)
                return startAll;
            return [index_js_1.shell.and_(`vagrant up ${machine}`, cmd.script), startAll];
        },
    },
    {
        name: "workon_doesnt_exists",
        match: (0, utils_js_1.forApp)(["workon"], (cmd) => {
            const parts = cmd.scriptParts;
            return parts.length >= 2 && !getWorkonEnvironments().includes(parts[1]);
        }),
        getNewCommand: (cmd) => {
            const misspelled = cmd.scriptParts[1] ?? "";
            const createNew = `mkvirtualenv ${misspelled}`;
            const available = getWorkonEnvironments();
            if (available.length > 0) {
                return [...(0, utils_js_1.replaceCommand)(cmd, misspelled, available), createNew];
            }
            return createNew;
        },
    },
];
//# sourceMappingURL=devToolRules.js.map