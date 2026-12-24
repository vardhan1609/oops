from __future__ import annotations

import os

from ..types import Command
from ..utils import for_app


def _is_recursive(part: str) -> bool:
    if part == "--recurse":
        return True
    return not part.startswith("--") and part.startswith("-") and "r" in part


def _isdir(part: str) -> bool:
    return not part.startswith("-") and os.path.isdir(part)


@for_app("prove")
def match(command: Command) -> bool:
    parts = command.script_parts[1:]
    return (
        "NOTESTS" in (command.output or "")
        and not any(_is_recursive(part) for part in parts)
        and any(_isdir(part) for part in parts)
    )


def get_new_command(command: Command) -> str:
    parts = command.script_parts
    parts.insert(1, "-r")
    return " ".join(parts)
