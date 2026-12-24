from __future__ import annotations

import os
import re

from ..shells import shell
from ..specific.ros import COLCON_FLAG_FIXES, COLCON_VERBS
from ..types import Command
from ..utils import for_app, replace_argument, replace_command

_INVALID_CHOICE_RE = re.compile(r"invalid choice: '([^']+)'")


@for_app("colcon")
def match(command: Command) -> bool:
    output = command.output or ""
    lower = output.lower()
    parts = command.script_parts

    if _INVALID_CHOICE_RE.search(output):
        return True
    if "unrecognized arguments:" in lower and any(flag in parts for flag in COLCON_FLAG_FIXES):
        return True
    if os.path.basename(os.getcwd()) == "src" and (
        "warning" in lower or "error" in lower or "summary: 0 packages" in lower
    ):
        return True
    return False


def get_new_command(command: Command) -> str | list[str]:
    output = command.output or ""
    lower = output.lower()
    parts = command.script_parts

    matched = _INVALID_CHOICE_RE.search(output)
    if matched:
        return replace_command(command, matched.group(1), COLCON_VERBS)

    if "unrecognized arguments:" in lower:
        script = command.script
        for bad, fixed in COLCON_FLAG_FIXES.items():
            if bad in parts:
                script = replace_argument(script, bad, fixed)
        return script

    if os.path.basename(os.getcwd()) == "src":
        return shell.and_("cd ..", command.script)

    return []
