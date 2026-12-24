from __future__ import annotations

from ..types import Command
from ..utils import for_app


@for_app("python")
def match(command: Command) -> bool:
    return not command.script.endswith(".py")


def get_new_command(command: Command) -> str:
    return f"{command.script}.py"
