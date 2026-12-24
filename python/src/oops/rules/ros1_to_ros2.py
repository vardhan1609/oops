from __future__ import annotations

import os

from ..specific.ros import ROS1_TO_ROS2_MAP, ROS2_DISTROS
from ..types import Command
from ..utils import which

priority = 900


def _ros2_available() -> bool:
    if os.environ.get("ROS_VERSION") == "2":
        return True
    if os.environ.get("ROS_DISTRO", "").strip() in ROS2_DISTROS:
        return True
    if which("ros2"):
        return True
    return any(os.path.isdir(f"/opt/ros/{d}") for d in ROS2_DISTROS)


def match(command: Command) -> bool:
    parts = command.script_parts
    if not parts:
        return False
    bin_name = parts[0]
    if bin_name != "catkin_make" and bin_name not in ROS1_TO_ROS2_MAP:
        return False
    lower = (command.output or "").lower()
    return ("not found" in lower or "is not recognized as" in lower) and _ros2_available()


def get_new_command(command: Command) -> str:
    parts = command.script_parts
    bin_name = parts[0]
    rest = parts[1:]

    if bin_name == "catkin_make":
        converted: list[str] = ["colcon", "build"]
        for tok in rest:
            if tok in ("--pkg", "--only-pkg-with-deps"):
                converted.append("--packages-select")
            else:
                converted.append(tok)
        return " ".join(converted)

    mapped = ROS1_TO_ROS2_MAP[bin_name]
    if not rest:
        return mapped
    return f"{mapped} {' '.join(rest)}"
