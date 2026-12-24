from __future__ import annotations

from ..types import Command
from ..utils import for_app


@for_app("javac")
def match(command: Command) -> bool:
    return not command.script.endswith(".java")


def get_new_command(command: Command) -> str:
    return f"{command.script}.java"
