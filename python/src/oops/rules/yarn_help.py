from __future__ import annotations

import re

from ..system import open_command
from ..types import Command
from ..utils import for_app


@for_app("yarn", at_least=2)
def match(command: Command) -> bool:
    return (
        command.script_parts[1] == "help"
        and "for documentation about this command." in (command.output or "")
    )


def get_new_command(command: Command) -> str:
    url = re.findall(
        r"Visit ([^ ]*) for documentation about this command.",
        command.output or "",
    )[0]
    return open_command(url)
