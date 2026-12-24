from __future__ import annotations

import os

from ..types import Command
from ..utils import for_app


@for_app("cat", at_least=1)
def match(command: Command) -> bool:
    return (command.output or "").startswith("cat: ") and os.path.isdir(command.script_parts[1])


def get_new_command(command: Command) -> str:
    return command.script.replace("cat", "ls", 1)
