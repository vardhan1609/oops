from __future__ import annotations

import re

from ..types import Command
from ..utils import cache, eager, for_app, get_closest
from ._helpers import run_command_lines

regex = re.compile(r'Warning: Task "(.*)" not found.')


@for_app("grunt")
def match(command: Command) -> bool:
    return bool(regex.findall(command.output or ""))


@cache("Gruntfile.js")
@eager
def _get_all_tasks():
    should_yield = False
    for raw in run_command_lines(["grunt", "--help"]):
        line = raw.strip()
        if "Available tasks" in line:
            should_yield = True
            continue
        if should_yield and not line:
            return
        if "  " in line:
            yield line.split(" ")[0]


def get_new_command(command: Command) -> str:
    misspelled_task = regex.findall(command.output or "")[0].split(":")[0]
    tasks = _get_all_tasks()
    fixed = get_closest(misspelled_task, tasks) or ""
    return command.script.replace(f" {misspelled_task}", f" {fixed}")
