from __future__ import annotations

import re

from ..types import Command
from ..utils import for_app, replace_argument

_ROS2_NAME_NOUNS = frozenset({"node", "topic", "service", "action", "param"})
_ERROR_MARKERS = (
    "must start with a '/'",
    'must start with a "/"',
    "must start with '/'",
    "invalid topic name",
    "invalid node name",
    "invalid service name",
    "invalid action name",
)


def _find_missing_slash_target(command: Command) -> tuple[str, str] | None:
    ns_match = re.search(r"(__ns:=)([^/\s]+)", command.script)
    if ns_match:
        return ns_match.group(0), f"{ns_match.group(1)}/{ns_match.group(2)}"

    parts = command.script_parts
    if len(parts) >= 4 and parts[1] in _ROS2_NAME_NOUNS:
        for arg in parts[3:]:
            if not arg.startswith("-") and not arg.startswith("/"):
                return arg, f"/{arg}"
    return None


@for_app("ros2", at_least=3)
def match(command: Command) -> bool:
    lower = (command.output or "").lower()
    if not any(marker in lower for marker in _ERROR_MARKERS):
        return False
    return _find_missing_slash_target(command) is not None


def get_new_command(command: Command) -> str:
    pair = _find_missing_slash_target(command)
    if not pair:
        return command.script
    old_arg, new_arg = pair
    return replace_argument(command.script, old_arg, new_arg)
