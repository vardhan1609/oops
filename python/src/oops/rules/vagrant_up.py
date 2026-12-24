from __future__ import annotations

from ..shells import shell
from ..types import Command
from ..utils import for_app


@for_app("vagrant")
def match(command: Command) -> bool:
    return "run `vagrant up`" in (command.output or "").lower()


def get_new_command(command: Command) -> str | list[str]:
    cmds = command.script_parts
    machine = cmds[2] if len(cmds) >= 3 else None
    start_all = shell.and_("vagrant up", command.script)
    if machine is None:
        return start_all
    return [shell.and_(f"vagrant up {machine}", command.script), start_all]
