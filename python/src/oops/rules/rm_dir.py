from __future__ import annotations

import re

from ..specific.sudo import sudo_support
from ..types import Command


@sudo_support
def match(command: Command) -> bool:
    return "rm" in command.script and "is a directory" in (command.output or "").lower()


@sudo_support
def get_new_command(command: Command) -> str:
    arguments = "-r" if "hdfs" in command.script else "-rf"
    return re.sub(r"\brm (.*)", f"rm {arguments} \\1", command.script)
