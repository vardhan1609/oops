from __future__ import annotations

import re

from ..specific.git import git_support
from ..types import Command
from ..utils import replace_command


@git_support
def match(command: Command) -> bool:
    return "bisect" in command.script_parts and "usage: git bisect" in (command.output or "")


@git_support
def get_new_command(command: Command) -> list[str]:
    broken = re.findall(r"git bisect ([^ $]*).*", command.script)[0]
    usage = re.findall(r"usage: git bisect \[([^\]]+)\]", command.output or "")[0]
    return replace_command(command, broken, usage.split("|"))
