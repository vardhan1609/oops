from __future__ import annotations

import os

from ..specific.sudo import sudo_support
from ..types import Command


def _get_destination(script_parts: list[str]) -> str | None:
    for part in script_parts:
        if part not in {"ln", "-s", "--symbolic"} and os.path.exists(part):
            return part
    return None


@sudo_support
def match(command: Command) -> bool:
    parts = command.script_parts
    return (
        bool(parts)
        and parts[0] == "ln"
        and bool({"-s", "--symbolic"}.intersection(parts))
        and "File exists" in (command.output or "")
        and _get_destination(parts) is not None
    )


@sudo_support
def get_new_command(command: Command) -> str:
    parts = command.script_parts
    destination = _get_destination(parts)
    assert destination is not None
    parts.remove(destination)
    parts.append(destination)
    return " ".join(parts)
