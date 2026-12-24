from __future__ import annotations

import re

from ..types import Command


def match(command: Command) -> bool:
    return (
        "$: command not found" in (command.output or "")
        and re.search(r"^[\s]*\$ [\S]+", command.script) is not None
    )


def get_new_command(command: Command) -> str:
    return command.script.lstrip("$ ")
