from __future__ import annotations

from ..types import Command
from ..utils import for_app


@for_app("ag")
def match(command: Command) -> bool:
    return (command.output or "").endswith("run ag with -Q\n")


def get_new_command(command: Command) -> str:
    return command.script.replace("ag", "ag -Q", 1)
