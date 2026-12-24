from __future__ import annotations

import re

from ..specific.git import git_support
from ..types import Command
from ..utils import replace_argument


@git_support
def match(command: Command) -> bool:
    output = command.output or ""
    return (
        "merge" in command.script
        and " - not something we can merge" in output
        and "Did you mean this?" in output
    )


@git_support
def get_new_command(command: Command) -> str:
    output = command.output or ""
    unknown_branch = re.findall(r"merge: (.+) - not something we can merge", output)[0]
    remote_branch = re.findall(r"Did you mean this\?\n\t([^\n]+)", output)[0]
    return replace_argument(command.script, unknown_branch, remote_branch)
