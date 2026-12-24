from __future__ import annotations

from ..types import Command
from ..utils import for_app


@for_app("java")
def match(command: Command) -> bool:
    return command.script.endswith(".java")


def get_new_command(command: Command) -> str:
    return command.script[:-5]
