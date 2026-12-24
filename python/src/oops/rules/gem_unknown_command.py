from __future__ import annotations

import re

from ..types import Command
from ..utils import cache, eager, for_app, replace_command, which
from ._helpers import run_command_lines


@for_app("gem")
def match(command: Command) -> bool:
    output = command.output or ""
    return (
        "ERROR:  While executing gem ... (Gem::CommandLineError)" in output
        and "Unknown command" in output
    )


def _get_unknown_command(command: Command) -> str:
    return str(re.findall(r"Unknown command (.*)$", command.output or "")[0])


@eager
def _get_all_commands():
    for line in run_command_lines(["gem", "help", "commands"]):
        if line.startswith("    "):
            yield line.strip().split(" ")[0]


if which("gem"):
    _get_all_commands = cache(which("gem"))(_get_all_commands)


def get_new_command(command: Command) -> list[str]:
    unknown_command = _get_unknown_command(command)
    return replace_command(command, unknown_command, _get_all_commands())
