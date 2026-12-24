from __future__ import annotations

import os
import re

from ..shells import shell
from ..specific.ros import (
    ROS1_TOOLS,
    ROS2_DISTROS,
    ROS2_TOOLS,
    find_ros_setup_script,
    find_workspace_setup_script,
    get_setup_extension,
)
from ..types import Command

_PKG_NOT_FOUND_RE = re.compile(r"(?:Package '[^']+' not found|No executable found)", re.I)


def match(command: Command) -> bool:
    parts = command.script_parts
    if not parts:
        return False
    bin_name = parts[0]
    output = command.output or ""
    lower = output.lower()

    if bin_name in ROS2_TOOLS and ("not found" in lower or "is not recognized as" in lower):
        return True

    if bin_name in ROS1_TOOLS and ("not found" in lower or "is not recognized as" in lower):
        return find_ros_setup_script(prefer_ros1=True) is not None

    if bin_name == "ros2" and _PKG_NOT_FOUND_RE.search(output):
        return find_workspace_setup_script() is not None

    return False


def get_new_command(command: Command) -> str:
    parts = command.script_parts
    bin_name = parts[0] if parts else ""
    output = command.output or ""
    ext = get_setup_extension()

    if bin_name == "ros2" and _PKG_NOT_FOUND_RE.search(output):
        ws = find_workspace_setup_script() or f"install/setup.{ext}"
        return shell.and_(f"source {ws}", command.script)

    setup = find_ros_setup_script(prefer_ros1=bin_name in ROS1_TOOLS)
    if setup:
        return shell.and_(f"source {setup}", command.script)

    distro = os.environ.get("ROS_DISTRO", "").strip()
    if distro not in ROS2_DISTROS:
        distro = "humble"
    return shell.and_(f"source /opt/ros/{distro}/setup.{ext}", command.script)
