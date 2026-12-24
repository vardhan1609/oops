from __future__ import annotations

import re

from ..specific.git import git_support
from ..types import Command
from ..utils import get_all_matched_commands, replace_command


@git_support
def match(command: Command) -> bool:
    return "lfs" in command.script and "Did you mean this?" in (command.output or "")


@git_support
def get_new_command(command: Command) -> list[str]:
    output = command.output or ""
    broken_cmd = re.findall(r'Error: unknown command "([^"]*)" for "git-lfs"', output)[0]
    matched = get_all_matched_commands(output, ["Did you mean", " for usage."])
    return replace_command(command, broken_cmd, matched)
