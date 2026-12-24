from __future__ import annotations

import re

from ..types import Command
from ..utils import for_app, replace_argument, which


def _get_command_name(command: Command) -> str | None:
    found = re.findall(r"sudo: (.*): command not found", command.output or "")
    return found[0] if found else None


@for_app("sudo")
def match(command: Command) -> bool:
    if "command not found" in (command.output or ""):
        command_name = _get_command_name(command)
        return bool(command_name and which(command_name))
    return False


def get_new_command(command: Command) -> str:
    command_name = _get_command_name(command)
    assert command_name is not None
    return replace_argument(
        command.script, command_name, f'env "PATH=$PATH" {command_name}'
    )
