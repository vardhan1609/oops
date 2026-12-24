from __future__ import annotations

from ..types import Command
from ..utils import for_app


@for_app("grep")
def match(command: Command) -> bool:
    return "is a directory" in (command.output or "").lower()


def get_new_command(command: Command) -> str:
    return f"grep -r {command.script[5:]}"
