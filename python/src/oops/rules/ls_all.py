from __future__ import annotations

from ..types import Command
from ..utils import for_app


@for_app("ls")
def match(command: Command) -> bool:
    return (command.output or "").strip() == ""


def get_new_command(command: Command) -> str:
    return " ".join(["ls", "-A"] + command.script_parts[1:])
