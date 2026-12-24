/** ROS 1 / ROS 2 Humble & colcon helpers and command registries (browser-safe via RuntimeAdapter). */
export declare const ROS2_DISTROS: readonly ["humble", "jazzy", "iron", "rolling", "foxy", "galactic"];
export declare const ROS1_DISTROS: readonly ["noetic", "melodic", "kinetic"];
export declare const ROS2_TOP_COMMANDS: readonly ["action", "bag", "component", "daemon", "doctor", "extension_points", "extensions", "interface", "launch", "lifecycle", "multicast", "node", "param", "pkg", "run", "security", "service", "topic", "wtf"];
export declare const ROS2_SUBCOMMANDS: Record<string, readonly string[]>;
export declare const ROS2_VERB_SHORTCUTS: Record<string, string>;
export declare const ROS2_TOOLS: readonly ["ros2", "colcon", "rqt", "rqt_graph", "rviz2", "rosdep"];
export declare const ROS1_TOOLS: readonly ["roscore", "rosrun", "roslaunch", "rostopic", "rosnode", "rosservice", "rosparam", "rosmsg", "rossrv", "rosbag", "catkin_make"];
export declare const ROS1_TO_ROS2_MAP: Record<string, string>;
export declare const COLCON_VERBS: readonly ["build", "test", "test-result", "list", "info", "graph", "metadata", "mixin"];
export declare const COLCON_FLAG_FIXES: Record<string, string>;
export declare function getRosSetupExtension(): string;
export declare function findRosSetupScript(preferRos1?: boolean): string | null;
export declare function findWorkspaceSetupScript(): string | null;
