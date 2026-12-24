from __future__ import annotations

from ..types import Command
from ..utils import eager, for_app, get_closest


@for_app("fab")
def match(command: Command) -> bool:
    return "Warning: Command(s) not found:" in (command.output or "")


@eager
def _get_between(content: str, start: str, end: str | None = None):
    should_yield = False
    for line in content.split("\n"):
        if start in line:
            should_yield = True
            continue
        if end and end in line:
            return
        if should_yield and line:
            yield line.strip().split(" ")[0]


def get_new_command(command: Command) -> str:
    output = command.output or ""
    not_found_commands = _get_between(
        output, "Warning: Command(s) not found:", "Available commands:"
    )
    possible_commands = _get_between(output, "Available commands:")

    script = command.script
    for not_found in not_found_commands:
        fix = get_closest(not_found, possible_commands)
        if fix:
            script = script.replace(f" {not_found}", f" {fix}")
    return script
