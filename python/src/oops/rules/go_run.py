from __future__ import annotations

from ..types import Command
from ..utils import for_app


@for_app("go")
def match(command: Command) -> bool:
    return command.script.startswith("go run ") and not command.script.endswith(".go")


def get_new_command(command: Command) -> str:
    return f"{command.script}.go"
