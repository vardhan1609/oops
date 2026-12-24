from __future__ import annotations

from ..specific.git import git_support
from ..types import Command
from ..utils import replace_argument


@git_support
def match(command: Command) -> bool:
    return "tag" in command.script_parts and "already exists" in (command.output or "")


@git_support
def get_new_command(command: Command) -> str:
    return replace_argument(command.script, "tag", "tag --force")
