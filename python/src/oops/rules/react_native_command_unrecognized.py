from __future__ import annotations

import re

from ..types import Command
from ..utils import cache, eager, for_app, replace_command
from ._helpers import run_command_lines


@for_app("react-native")
def match(command: Command) -> bool:
    return bool(re.findall(r"Unrecognized command '.*'", command.output or ""))


@cache("package.json")
@eager
def _get_commands():
    should_yield = False
    for raw in run_command_lines(["react-native", "--help"]):
        line = raw.strip()
        if not line:
            continue
        if "Commands:" in line:
            should_yield = True
            continue
        if should_yield:
            yield line.split(" ")[0]


def get_new_command(command: Command) -> list[str]:
    misspelled = re.findall(r"Unrecognized command '(.*)'", command.output or "")[0]
    return replace_command(command, misspelled, _get_commands())
