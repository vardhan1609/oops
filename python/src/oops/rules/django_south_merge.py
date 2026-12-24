from __future__ import annotations

from ..types import Command


def match(command: Command) -> bool:
    return (
        "manage.py" in command.script
        and "migrate" in command.script
        and "--merge: will just attempt the migration" in (command.output or "")
    )


def get_new_command(command: Command) -> str:
    return f"{command.script} --merge"
