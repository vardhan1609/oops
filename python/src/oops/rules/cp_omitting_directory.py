from __future__ import annotations

import re

from ..specific.sudo import sudo_support
from ..types import Command
from ..utils import for_app


@sudo_support
@for_app("cp")
def match(command: Command) -> bool:
    output = (command.output or "").lower()
    return "omitting directory" in output or "is a directory" in output


@sudo_support
def get_new_command(command: Command) -> str:
    return re.sub(r"^cp", "cp -a", command.script)
