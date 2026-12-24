from __future__ import annotations

import re

from ..specific.npm import get_scripts, npm_available
from ..types import Command
from ..utils import for_app, replace_command

enabled_by_default = npm_available


@for_app("npm")
def match(command: Command) -> bool:
    return (
        any(part.startswith("ru") for part in command.script_parts)
        and "npm ERR! missing script: " in (command.output or "")
    )


def get_new_command(command: Command) -> list[str]:
    misspelled_script = re.findall(r".*missing script: (.*)\n", command.output or "")[0]
    return replace_command(command, misspelled_script, get_scripts())
