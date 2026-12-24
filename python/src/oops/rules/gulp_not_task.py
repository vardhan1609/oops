from __future__ import annotations

import re

from ..types import Command
from ..utils import cache, for_app, replace_command
from ._helpers import run_command_lines


@for_app("gulp")
def match(command: Command) -> bool:
    return "is not in your gulpfile" in (command.output or "")


@cache("gulpfile.js")
def get_gulp_tasks() -> list[str]:
    return [line for line in run_command_lines(["gulp", "--tasks-simple"]) if line]


def get_new_command(command: Command) -> list[str]:
    wrong_task = re.findall(r"Task '(\w+)' is not in your gulpfile", command.output or "")[0]
    return replace_command(command, wrong_task, get_gulp_tasks())
