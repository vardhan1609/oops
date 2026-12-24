from __future__ import annotations

from ..specific.git import git_support
from ..types import Command
from ..utils import replace_argument


@git_support
def match(command: Command) -> bool:
    files = [arg for arg in command.script_parts[2:] if not arg.startswith("-")]
    return "diff" in command.script and "--no-index" not in command.script and len(files) == 2


@git_support
def get_new_command(command: Command) -> str:
    return replace_argument(command.script, "diff", "diff --no-index")
