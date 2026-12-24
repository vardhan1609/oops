from __future__ import annotations

import re

from ..specific.sudo import sudo_support
from ..types import Command


@sudo_support
def match(command: Command) -> bool:
    return "command not found" in (command.output or "").lower() and "\u00a0" in command.script


@sudo_support
def get_new_command(command: Command) -> str:
    return re.sub("\u00a0", " ", command.script)
