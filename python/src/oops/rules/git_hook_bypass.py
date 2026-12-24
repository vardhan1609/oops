from __future__ import annotations

from ..specific.git import git_support
from ..types import Command
from ..utils import replace_argument

hooked_commands = ("am", "commit", "push")
priority = 1100
requires_output = False


@git_support
def match(command: Command) -> bool:
    return any(hooked in command.script_parts for hooked in hooked_commands)


@git_support
def get_new_command(command: Command) -> str:
    hooked = next(h for h in hooked_commands if h in command.script_parts)
    return replace_argument(command.script, hooked, f"{hooked} --no-verify")
