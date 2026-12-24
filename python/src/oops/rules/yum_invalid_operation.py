from __future__ import annotations

from collections.abc import Iterator
from itertools import dropwhile, islice, takewhile

from ..specific.sudo import sudo_support
from ..specific.yum import yum_available
from ..types import Command
from ..utils import cache, for_app, replace_command, which
from ._helpers import run_command_lines

enabled_by_default = yum_available


@sudo_support
@for_app("yum")
def match(command: Command) -> bool:
    return "No such command: " in (command.output or "")


def _get_operations() -> list[str]:
    lines = run_command_lines(["yum"])
    sliced: Iterator[str] = dropwhile(lambda line: not line.startswith("List of Commands:"), lines)
    sliced = islice(sliced, 2, None)
    block = list(takewhile(lambda line: line.strip(), sliced))
    return [line.strip().split(" ")[0] for line in block]


if which("yum"):
    _get_operations = cache(which("yum"))(_get_operations)


@sudo_support
def get_new_command(command: Command) -> list[str]:
    invalid_operation = command.script_parts[1]
    if invalid_operation == "uninstall":
        return [command.script.replace("uninstall", "remove")]
    return replace_command(command, invalid_operation, _get_operations())
