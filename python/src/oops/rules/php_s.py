from __future__ import annotations

from ..types import Command
from ..utils import for_app, replace_argument


@for_app("php", at_least=2)
def match(command: Command) -> bool:
    parts = command.script_parts
    return "-s" in parts and parts[-1] != "-s"


def get_new_command(command: Command) -> str:
    return replace_argument(command.script, "-s", "-S")
