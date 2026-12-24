"use strict";
/** Bundled ROS 1 / ROS 2 Humble & colcon rules (5 rules). */
Object.defineProperty(exports, "__esModule", { value: true });
exports.rosRules = void 0;
const runtime_js_1 = require("../platform/runtime.cjs");
const index_js_1 = require("../shells/index.cjs");
const ros_js_1 = require("../specific/ros.cjs");
const utils_js_1 = require("../utils.cjs");
const PKG_NOT_FOUND_RE = /(?:Package '[^']+' not found|No executable found)/i;
const INVALID_CHOICE_WITH_LIST_RE = /invalid choice: '([^']+)' \(choose from ([^)]+)\)/;
const COLCON_INVALID_CHOICE_RE = /invalid choice: '([^']+)'/;
const ROS2_NAME_NOUNS = new Set(["node", "topic", "service", "action", "param"]);
const ROS2_NAME_ERROR_MARKERS = [
    "must start with a '/'",
    'must start with a "/"',
    "must start with '/'",
    "invalid topic name",
    "invalid node name",
    "invalid service name",
    "invalid action name",
];
function findMissingSlashTarget(cmd) {
    const nsMatch = /(__ns:=)([^/\s]+)/.exec(cmd.script);
    if (nsMatch) {
        return [nsMatch[0], `${nsMatch[1]}/${nsMatch[2]}`];
    }
    const parts = cmd.scriptParts;
    if (parts.length >= 4 && ROS2_NAME_NOUNS.has(parts[1])) {
        for (const arg of parts.slice(3)) {
            if (!arg.startsWith("-") && !arg.startsWith("/")) {
                return [arg, `/${arg}`];
            }
        }
    }
    return null;
}
function isRos2Available() {
    const rt = (0, runtime_js_1.getRuntime)();
    const env = rt.getEnv();
    if (env.ROS_VERSION === "2")
        return true;
    if (ros_js_1.ROS2_DISTROS.includes((env.ROS_DISTRO ?? "").trim())) {
        return true;
    }
    if ((0, utils_js_1.which)("ros2"))
        return true;
    return ros_js_1.ROS2_DISTROS.some((d) => rt.isDir(`/opt/ros/${d}`));
}
exports.rosRules = [
    {
        name: "ros_not_sourced",
        match: (cmd) => {
            const parts = cmd.scriptParts;
            if (parts.length === 0)
                return false;
            const binName = parts[0];
            const output = cmd.output ?? "";
            const lower = output.toLowerCase();
            if (ros_js_1.ROS2_TOOLS.includes(binName) &&
                (lower.includes("not found") || lower.includes("is not recognized as"))) {
                return true;
            }
            if (ros_js_1.ROS1_TOOLS.includes(binName) &&
                (lower.includes("not found") || lower.includes("is not recognized as"))) {
                return (0, ros_js_1.findRosSetupScript)(true) !== null;
            }
            if (binName === "ros2" && PKG_NOT_FOUND_RE.test(output)) {
                return (0, ros_js_1.findWorkspaceSetupScript)() !== null;
            }
            return false;
        },
        getNewCommand: (cmd) => {
            const parts = cmd.scriptParts;
            const binName = parts[0] ?? "";
            const output = cmd.output ?? "";
            const ext = (0, ros_js_1.getRosSetupExtension)();
            if (binName === "ros2" && PKG_NOT_FOUND_RE.test(output)) {
                const ws = (0, ros_js_1.findWorkspaceSetupScript)() ?? `install/setup.${ext}`;
                return index_js_1.shell.and_(`source ${ws}`, cmd.script);
            }
            const setup = (0, ros_js_1.findRosSetupScript)(ros_js_1.ROS1_TOOLS.includes(binName));
            if (setup) {
                return index_js_1.shell.and_(`source ${setup}`, cmd.script);
            }
            const envDistro = ((0, runtime_js_1.getRuntime)().getEnv().ROS_DISTRO ?? "").trim();
            const distro = ros_js_1.ROS2_DISTROS.includes(envDistro)
                ? envDistro
                : "humble";
            return index_js_1.shell.and_(`source /opt/ros/${distro}/setup.${ext}`, cmd.script);
        },
    },
    {
        name: "ros2_unknown_command",
        match: (0, utils_js_1.forApp)(["ros2"], (cmd) => {
            const output = cmd.output ?? "";
            const lower = output.toLowerCase();
            const parts = cmd.scriptParts;
            if (INVALID_CHOICE_WITH_LIST_RE.test(output))
                return true;
            if (lower.includes("unrecognized arguments:") &&
                parts.slice(1).some((f) => f === "-v" || f === "--list")) {
                return true;
            }
            if (output.includes("usage: ros2") &&
                (lower.includes("invalid choice") ||
                    (parts.length >= 2 && ["msg", "srv", "version"].includes(parts[1])) ||
                    (parts.length >= 3 &&
                        parts[1] in ros_js_1.ROS2_SUBCOMMANDS &&
                        !ros_js_1.ROS2_SUBCOMMANDS[parts[1]].includes(parts[2]) &&
                        !parts[2].startsWith("-")))) {
                return true;
            }
            return false;
        }, 1),
        getNewCommand: (cmd) => {
            const parts = cmd.scriptParts;
            const output = cmd.output ?? "";
            const lower = output.toLowerCase();
            if (parts.slice(1).includes("-v") && lower.includes("unrecognized arguments: -v")) {
                return [(0, utils_js_1.replaceArgument)(cmd.script, "-v", "--version")];
            }
            if (parts.slice(1).includes("--list") && lower.includes("unrecognized arguments: --list")) {
                return [(0, utils_js_1.replaceArgument)(cmd.script, "--list", "list")];
            }
            if (parts.length >= 2 && parts[1] === "version" && lower.includes("invalid choice")) {
                return [(0, utils_js_1.replaceArgument)(cmd.script, "version", "--version")];
            }
            const matched = INVALID_CHOICE_WITH_LIST_RE.exec(output);
            if (matched) {
                const broken = matched[1];
                const choices = matched[2]
                    .split(",")
                    .map((c) => c.trim().replace(/^['"]|['"]$/g, ""))
                    .filter(Boolean);
                const shortcut = ros_js_1.ROS2_VERB_SHORTCUTS[broken];
                if (shortcut && choices.includes(shortcut)) {
                    return [(0, utils_js_1.replaceArgument)(cmd.script, broken, shortcut)];
                }
                return (0, utils_js_1.replaceCommand)(cmd, broken, choices);
            }
            if (parts.length >= 2 && (parts[1] === "msg" || parts[1] === "srv")) {
                return [(0, utils_js_1.replaceArgument)(cmd.script, parts[1], "interface")];
            }
            if (parts.length >= 3 && parts[1] in ros_js_1.ROS2_SUBCOMMANDS) {
                const broken = parts[2];
                const verbs = ros_js_1.ROS2_SUBCOMMANDS[parts[1]];
                const shortcut = ros_js_1.ROS2_VERB_SHORTCUTS[broken];
                if (shortcut && verbs.includes(shortcut)) {
                    return [(0, utils_js_1.replaceArgument)(cmd.script, broken, shortcut)];
                }
                return (0, utils_js_1.replaceCommand)(cmd, broken, verbs);
            }
            if (parts.length >= 2) {
                return (0, utils_js_1.replaceCommand)(cmd, parts[1], ros_js_1.ROS2_TOP_COMMANDS);
            }
            return [];
        },
    },
    {
        name: "ros2_name_leading_slash",
        match: (0, utils_js_1.forApp)(["ros2"], (cmd) => {
            const lower = (cmd.output ?? "").toLowerCase();
            if (!ROS2_NAME_ERROR_MARKERS.some((marker) => lower.includes(marker)))
                return false;
            return findMissingSlashTarget(cmd) !== null;
        }, 3),
        getNewCommand: (cmd) => {
            const pair = findMissingSlashTarget(cmd);
            if (!pair)
                return cmd.script;
            return (0, utils_js_1.replaceArgument)(cmd.script, pair[0], pair[1]);
        },
    },
    {
        name: "colcon_build",
        match: (0, utils_js_1.forApp)(["colcon"], (cmd) => {
            const output = cmd.output ?? "";
            const lower = output.toLowerCase();
            const parts = cmd.scriptParts;
            if (COLCON_INVALID_CHOICE_RE.test(output))
                return true;
            if (lower.includes("unrecognized arguments:") && parts.some((p) => p in ros_js_1.COLCON_FLAG_FIXES)) {
                return true;
            }
            const rt = (0, runtime_js_1.getRuntime)();
            if (rt.basename(rt.cwd()) === "src" &&
                (lower.includes("warning") || lower.includes("error") || lower.includes("summary: 0 packages"))) {
                return true;
            }
            return false;
        }),
        getNewCommand: (cmd) => {
            const output = cmd.output ?? "";
            const lower = output.toLowerCase();
            const parts = cmd.scriptParts;
            const matched = COLCON_INVALID_CHOICE_RE.exec(output);
            if (matched) {
                return (0, utils_js_1.replaceCommand)(cmd, matched[1], ros_js_1.COLCON_VERBS);
            }
            if (lower.includes("unrecognized arguments:")) {
                let script = cmd.script;
                for (const [bad, fixed] of Object.entries(ros_js_1.COLCON_FLAG_FIXES)) {
                    if (parts.includes(bad)) {
                        script = (0, utils_js_1.replaceArgument)(script, bad, fixed);
                    }
                }
                return script;
            }
            const rt = (0, runtime_js_1.getRuntime)();
            if (rt.basename(rt.cwd()) === "src") {
                return index_js_1.shell.and_("cd ..", cmd.script);
            }
            return [];
        },
    },
    {
        name: "ros1_to_ros2",
        priority: 900,
        match: (cmd) => {
            const parts = cmd.scriptParts;
            if (parts.length === 0)
                return false;
            const binName = parts[0];
            if (binName !== "catkin_make" && !(binName in ros_js_1.ROS1_TO_ROS2_MAP)) {
                return false;
            }
            const lower = (cmd.output ?? "").toLowerCase();
            return ((lower.includes("not found") || lower.includes("is not recognized as")) &&
                isRos2Available());
        },
        getNewCommand: (cmd) => {
            const parts = cmd.scriptParts;
            const binName = parts[0];
            const rest = parts.slice(1);
            if (binName === "catkin_make") {
                const converted = ["colcon", "build"];
                for (const tok of rest) {
                    if (tok === "--pkg" || tok === "--only-pkg-with-deps") {
                        converted.push("--packages-select");
                    }
                    else {
                        converted.push(tok);
                    }
                }
                return converted.join(" ");
            }
            const mapped = ros_js_1.ROS1_TO_ROS2_MAP[binName];
            return rest.length > 0 ? `${mapped} ${rest.join(" ")}` : mapped;
        },
    },
];
//# sourceMappingURL=rosRules.js.map