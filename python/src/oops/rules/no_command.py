from __future__ import annotations

from ..specific.sudo import sudo_support
from ..types import Command
from ..utils import (
    get_all_executables,
    get_close_matches,
    get_closest,
    get_valid_history_without_current,
    which,
)

priority = 3000


@sudo_support
def match(command: Command) -> bool:
    parts = command.script_parts
    output = command.output or ""
    return (
        bool(parts)
        and not which(parts[0])
        and ("not found" in output or "is not recognized as" in output)
        and bool(get_close_matches(parts[0], get_all_executables()))
    )


def _get_used_executables(command: Command):
    for script in get_valid_history_without_current(command):
        yield script.split(" ")[0]


@sudo_support
def get_new_command(command: Command) -> list[str]:
    old_command = command.script_parts[0]
    already_used = get_closest(
        old_command, _get_used_executables(command), fallback_to_first=False
    )
    new_cmds: list[str] = [already_used] if already_used else []
    new_cmds.extend(
        cmd
        for cmd in get_close_matches(old_command, get_all_executables())
        if cmd not in new_cmds
    )
    return [command.script.replace(old_command, cmd, 1) for cmd in new_cmds]
