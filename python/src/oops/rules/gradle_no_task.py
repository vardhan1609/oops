from __future__ import annotations

import re

from ..types import Command
from ..utils import eager, for_app, replace_command
from ._helpers import run_command_lines

regex = re.compile(r"Task '(.*)' (is ambiguous|not found)")


@for_app("gradle", "gradlew")
def match(command: Command) -> bool:
    return bool(regex.findall(command.output or ""))


@eager
def _get_all_tasks(gradle: str):
    should_yield = False
    for raw in run_command_lines([gradle, "tasks"]):
        line = raw.strip()
        if line.startswith("----"):
            should_yield = True
            continue
        if not line:
            should_yield = False
            continue
        if should_yield and not line.startswith("All tasks runnable from root project"):
            yield line.split(" ")[0]


def get_new_command(command: Command) -> list[str]:
    wrong_task = regex.findall(command.output or "")[0][0]
    all_tasks = _get_all_tasks(command.script_parts[0])
    return replace_command(command, wrong_task, all_tasks)
