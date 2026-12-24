from __future__ import annotations

from ..types import Command
from ..utils import get_all_executables, memoize

priority = 4000


@memoize
def _get_executable(script_part: str) -> str | None:
    for executable in get_all_executables():
        if len(executable) > 1 and script_part.startswith(executable):
            return executable
    return None


def match(command: Command) -> bool:
    parts = command.script_parts
    return bool(
        parts
        and parts[0] not in get_all_executables()
        and _get_executable(parts[0])
    )


def get_new_command(command: Command) -> str:
    executable = _get_executable(command.script_parts[0])
    assert executable is not None
    return command.script.replace(executable, f"{executable} ", 1)
