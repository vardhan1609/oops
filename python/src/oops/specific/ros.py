"""ROS 1 / ROS 2 Humble & colcon helpers and command registries."""

from __future__ import annotations

import os
from collections.abc import Mapping

ROS2_DISTROS: tuple[str, ...] = ("humble", "jazzy", "iron", "rolling", "foxy", "galactic")
ROS1_DISTROS: tuple[str, ...] = ("noetic", "melodic", "kinetic")

ROS2_TOP_COMMANDS: tuple[str, ...] = (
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
)

ROS2_SUBCOMMANDS: Mapping[str, tuple[str, ...]] = {
    "node": ("info", "list"),
    "topic": ("bw", "delay", "echo", "find", "hz", "info", "list", "pub", "type"),
    "service": ("call", "find", "list", "type"),
    "action": ("info", "list", "send_goal"),
    "pkg": ("create", "executables", "list", "prefix", "xml"),
    "interface": ("list", "package", "packages", "proto", "show"),
    "param": ("delete", "describe", "dump", "get", "list", "set"),
    "bag": ("info", "play", "record", "reindex"),
    "daemon": ("start", "status", "stop"),
}

ROS2_VERB_SHORTCUTS: Mapping[str, str] = {
    "ls": "list",
    "inf": "info",
    "shw": "show",
    "rec": "record",
    "send": "send_goal",
    "execs": "executables",
    "rm": "delete",
    "del": "delete",
    "msg": "interface",
    "srv": "interface",
}

ROS2_TOOLS: tuple[str, ...] = ("ros2", "colcon", "rqt", "rqt_graph", "rviz2", "rosdep")

ROS1_TOOLS: tuple[str, ...] = (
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
)

ROS1_TO_ROS2_MAP: Mapping[str, str] = {
    "rostopic": "ros2 topic",
    "rosnode": "ros2 node",
    "rosservice": "ros2 service",
    "rosparam": "ros2 param",
    "rosrun": "ros2 run",
    "roslaunch": "ros2 launch",
    "rosmsg": "ros2 interface",
    "rossrv": "ros2 interface",
    "rosbag": "ros2 bag",
}

COLCON_VERBS: tuple[str, ...] = (
    "build",
    "test",
    "test-result",
    "list",
    "info",
    "graph",
    "metadata",
    "mixin",
)

COLCON_FLAG_FIXES: Mapping[str, str] = {
    "--package-select": "--packages-select",
    "--packages_select": "--packages-select",
    "--symlink": "--symlink-install",
    "--symlink_install": "--symlink-install",
    "--continue_on_error": "--continue-on-error",
}


def get_setup_extension() -> str:
    """Return preferred ROS setup script extension for active shell."""
    active = os.environ.get("OOPS_SHELL", "").lower()
    return "zsh" if active == "zsh" else "bash"


def find_ros_setup_script(*, prefer_ros1: bool = False) -> str | None:
    """Locate an installed `/opt/ros/<distro>/setup.<sh>` file, if present."""
    ext = get_setup_extension()
    distro_env = os.environ.get("ROS_DISTRO", "").strip()
    ordered = list(ROS1_DISTROS + ROS2_DISTROS) if prefer_ros1 else list(ROS2_DISTROS + ROS1_DISTROS)
    if distro_env:
        ordered = [distro_env] + [d for d in ordered if d != distro_env]

    for distro in ordered:
        candidate = f"/opt/ros/{distro}/setup.{ext}"
        if os.path.isfile(candidate):
            return candidate
    return None


def find_workspace_setup_script() -> str | None:
    """Locate local or `~/ros2_ws` `install/setup.<sh>` overlay script if present."""
    ext = get_setup_extension()
    for candidate in (
        f"install/setup.{ext}",
        os.path.expanduser(f"~/ros2_ws/install/setup.{ext}"),
    ):
        if os.path.isfile(candidate):
            return candidate
    return None
