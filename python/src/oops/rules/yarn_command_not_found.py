from __future__ import annotations

import re

from ..types import Command
from ..utils import cache, eager, for_app, replace_argument, replace_command, which
from ._helpers import run_command_lines

regex = re.compile(r'error Command "(.*)" not found.')
npm_commands = {"require": "add"}


@for_app("yarn")
def match(command: Command) -> bool:
    return bool(regex.findall(command.output or ""))


@eager
def _get_all_tasks():
    should_yield = False
    for raw in run_command_lines(["yarn", "--help"]):
        line = raw.strip()
        if "Commands:" in line:
            should_yield = True
            continue
        if should_yield and "- " in line:
            yield line.split(" ")[-1]


if which("yarn"):
    _get_all_tasks = cache(which("yarn"))(_get_all_tasks)


def get_new_command(command: Command) -> str | list[str]:
    misspelled = regex.findall(command.output or "")[0]
    if misspelled in npm_commands:
        return replace_argument(command.script, misspelled, npm_commands[misspelled])
    return replace_command(command, misspelled, _get_all_tasks())
