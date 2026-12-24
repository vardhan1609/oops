from __future__ import annotations

import re

from ..specific.sudo import sudo_support
from ..types import Command


@sudo_support
def match(command: Command) -> bool:
    return "mkdir" in command.script and "No such file or directory" in (command.output or "")


@sudo_support
def get_new_command(command: Command) -> str:
    return re.sub(r"\bmkdir (.*)", r"mkdir -p \1", command.script)
