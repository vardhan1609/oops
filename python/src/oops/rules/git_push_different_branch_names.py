from __future__ import annotations

import re

from ..specific.git import git_support
from ..types import Command


@git_support
def match(command: Command) -> bool:
    return (
        "push" in command.script
        and "The upstream branch of your current branch does not match" in (command.output or "")
    )


@git_support
def get_new_command(command: Command) -> str:
    return str(re.findall(r"^ +(git push [^\s]+ [^\s]+)", command.output or "", re.MULTILINE)[0])
