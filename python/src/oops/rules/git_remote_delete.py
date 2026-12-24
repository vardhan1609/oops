from __future__ import annotations

import re

from ..specific.git import git_support
from ..types import Command


@git_support
def match(command: Command) -> bool:
    return "remote delete" in command.script


@git_support
def get_new_command(command: Command) -> str:
    return re.sub(r"delete", "remove", command.script, count=1)
