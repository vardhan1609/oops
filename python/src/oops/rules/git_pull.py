from __future__ import annotations

from ..shells import shell
from ..specific.git import git_support
from ..types import Command


@git_support
def match(command: Command) -> bool:
    return "pull" in command.script and "set-upstream" in (command.output or "")


@git_support
def get_new_command(command: Command) -> str:
    lines = (command.output or "").split("\n")
    line = lines[-3].strip()
    branch = line.split(" ")[-1]
    set_upstream = line.replace("<remote>", "origin").replace("<branch>", branch)
    return shell.and_(set_upstream, command.script)
