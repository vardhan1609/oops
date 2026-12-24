from __future__ import annotations

import os

from ..types import Command
from ..utils import for_app


def _get_actual_file(parts: list[str]) -> str | None:
    for part in parts[1:]:
        if os.path.isfile(part) or os.path.isdir(part):
            return part
    return None


@for_app("grep", "egrep")
def match(command: Command) -> bool:
    return ": No such file or directory" in (command.output or "") and bool(
        _get_actual_file(command.script_parts)
    )


def get_new_command(command: Command) -> str:
    parts = command.script_parts
    actual_file = _get_actual_file(parts)
    assert actual_file is not None
    parts.remove(actual_file)
    parts.append(actual_file)
    return " ".join(parts)
