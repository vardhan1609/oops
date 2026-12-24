"use strict";
/** ROS 1 / ROS 2 Humble & colcon helpers and command registries (browser-safe via RuntimeAdapter). */
Object.defineProperty(exports, "__esModule", { value: true });
exports.COLCON_FLAG_FIXES = exports.COLCON_VERBS = exports.ROS1_TO_ROS2_MAP = exports.ROS1_TOOLS = exports.ROS2_TOOLS = exports.ROS2_VERB_SHORTCUTS = exports.ROS2_SUBCOMMANDS = exports.ROS2_TOP_COMMANDS = exports.ROS1_DISTROS = exports.ROS2_DISTROS = void 0;
exports.getRosSetupExtension = getRosSetupExtension;
exports.findRosSetupScript = findRosSetupScript;
exports.findWorkspaceSetupScript = findWorkspaceSetupScript;
const runtime_js_1 = require("../platform/runtime.cjs");
exports.ROS2_DISTROS = ["humble", "jazzy", "iron", "rolling", "foxy", "galactic"];
exports.ROS1_DISTROS = ["noetic", "melodic", "kinetic"];
exports.ROS2_TOP_COMMANDS = [
    "action",
    "bag",
    "component",
    "daemon",
    "doctor",
    "extension_points",
    "extensions",
    "interface",
    "launch",
    "lifecycle",
    "multicast",
    "node",
    "param",
    "pkg",
    "run",
    "security",
    "service",
    "topic",
    "wtf",
];
exports.ROS2_SUBCOMMANDS = {
    node: ["info", "list"],
    topic: ["bw", "delay", "echo", "find", "hz", "info", "list", "pub", "type"],
    service: ["call", "find", "list", "type"],
    action: ["info", "list", "send_goal"],
    pkg: ["create", "executables", "list", "prefix", "xml"],
    interface: ["list", "package", "packages", "proto", "show"],
    param: ["delete", "describe", "dump", "get", "list", "set"],
    bag: ["info", "play", "record", "reindex"],
    daemon: ["start", "status", "stop"],
};
exports.ROS2_VERB_SHORTCUTS = {
    ls: "list",
    inf: "info",
    shw: "show",
    rec: "record",
    send: "send_goal",
    execs: "executables",
    rm: "delete",
    del: "delete",
    msg: "interface",
    srv: "interface",
};
exports.ROS2_TOOLS = ["ros2", "colcon", "rqt", "rqt_graph", "rviz2", "rosdep"];
exports.ROS1_TOOLS = [
    "roscore",
    "rosrun",
    "roslaunch",
    "rostopic",
    "rosnode",
    "rosservice",
    "rosparam",
    "rosmsg",
    "rossrv",
    "rosbag",
    "catkin_make",
];
exports.ROS1_TO_ROS2_MAP = {
    rostopic: "ros2 topic",
    rosnode: "ros2 node",
    rosservice: "ros2 service",
    rosparam: "ros2 param",
    rosrun: "ros2 run",
    roslaunch: "ros2 launch",
    rosmsg: "ros2 interface",
    rossrv: "ros2 interface",
    rosbag: "ros2 bag",
};
exports.COLCON_VERBS = [
    "build",
    "test",
    "test-result",
    "list",
    "info",
    "graph",
    "metadata",
    "mixin",
];
exports.COLCON_FLAG_FIXES = {
    "--package-select": "--packages-select",
    "--packages_select": "--packages-select",
    "--symlink": "--symlink-install",
    "--symlink_install": "--symlink-install",
    "--continue_on_error": "--continue-on-error",
};
function getRosSetupExtension() {
    const env = (0, runtime_js_1.getRuntime)().getEnv();
    const active = (env.OOPS_SHELL ?? "").toLowerCase();
    return active === "zsh" ? "zsh" : "bash";
}
function findRosSetupScript(preferRos1 = false) {
    const rt = (0, runtime_js_1.getRuntime)();
    const ext = getRosSetupExtension();
    const distroEnv = (rt.getEnv().ROS_DISTRO ?? "").trim();
    const baseList = preferRos1
        ? [...exports.ROS1_DISTROS, ...exports.ROS2_DISTROS]
        : [...exports.ROS2_DISTROS, ...exports.ROS1_DISTROS];
    const ordered = distroEnv
        ? [distroEnv, ...baseList.filter((d) => d !== distroEnv)]
        : baseList;
    for (const distro of ordered) {
        const candidate = `/opt/ros/${distro}/setup.${ext}`;
        if (rt.isFile(candidate))
            return candidate;
    }
    return null;
}
function findWorkspaceSetupScript() {
    const rt = (0, runtime_js_1.getRuntime)();
    const ext = getRosSetupExtension();
    const homeWs = rt.joinPath(rt.homedir(), "ros2_ws", "install", `setup.${ext}`);
    for (const candidate of [`install/setup.${ext}`, homeWs]) {
        if (rt.isFile(candidate))
            return candidate;
    }
    return null;
}
//# sourceMappingURL=ros.js.map