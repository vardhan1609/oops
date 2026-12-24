from __future__ import annotations

import re

from ..specific.archlinux import archlinux_env
from ..specific.sudo import sudo_support
from ..types import Command
from ..utils import for_app

enabled_by_default, _ = archlinux_env()


@sudo_support
@for_app("pacman")
def match(command: Command) -> bool:
    return (command.output or "").startswith("error: invalid option '-") and any(
        f" -{option}" in command.script for option in "surqfdvt"
    )


def get_new_command(command: Command) -> str:
    option = re.findall(r" -[dfqrstuv]", command.script)[0]
    return re.sub(option, option.upper(), command.script)
