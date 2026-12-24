from __future__ import annotations

from ..specific.sudo import sudo_support
from ..types import Command
from ..utils import for_app


@sudo_support
@for_app("pip")
def match(command: Command) -> bool:
    return "pip install" in command.script and "Permission denied" in (command.output or "")


def get_new_command(command: Command) -> str:
    if "--user" not in command.script:
        return command.script.replace(" install ", " install --user ")
    return f"sudo {command.script.replace(' --user', '')}"
