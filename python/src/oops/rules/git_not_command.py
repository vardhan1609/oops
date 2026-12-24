from __future__ import annotations

import re

from ..specific.git import git_support
from ..types import Command
from ..utils import get_all_matched_commands, replace_command


@git_support
def match(command: Command) -> bool:
    output = command.output or ""
    return " is not a git command. See 'git --help'." in output and (
        "The most similar command" in output or "Did you mean" in output
    )


@git_support
def get_new_command(command: Command) -> list[str]:
    output = command.output or ""
    broken_cmd = re.findall(r"git: '([^']*)' is not a git command", output)[0]
    matched = get_all_matched_commands(output, ["The most similar command", "Did you mean"])
    return replace_command(command, broken_cmd, matched)
