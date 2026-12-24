from __future__ import annotations

from collections.abc import Iterator
from itertools import dropwhile, islice, takewhile

from ..types import Command
from ..utils import cache, for_app, get_closest, replace_argument, which
from ._helpers import run_command_lines


def get_golang_commands() -> list[str]:
    lines = [line.strip() for line in run_command_lines(["go"], use_stderr=True)]
    sliced: Iterator[str] = dropwhile(lambda line: line != "The commands are:", lines)
    sliced = islice(sliced, 2, None)
    block = takewhile(lambda line: bool(line), sliced)
    return [line.split(" ")[0] for line in block]


if which("go"):
    get_golang_commands = cache(which("go"))(get_golang_commands)


@for_app("go")
def match(command: Command) -> bool:
    return "unknown command" in (command.output or "")


def get_new_command(command: Command) -> str:
    closest = get_closest(command.script_parts[1], get_golang_commands()) or ""
    return replace_argument(command.script, command.script_parts[1], closest)
