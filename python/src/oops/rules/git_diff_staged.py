from __future__ import annotations

from ..specific.git import git_support
from ..types import Command
from ..utils import replace_argument


@git_support
def match(command: Command) -> bool:
    return "diff" in command.script and "--staged" not in command.script


@git_support
def get_new_command(command: Command) -> str:
    return replace_argument(command.script, "diff", "diff --staged")
