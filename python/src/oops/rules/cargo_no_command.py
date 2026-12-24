from __future__ import annotations

import re

from ..types import Command
from ..utils import for_app, replace_argument


@for_app("cargo", at_least=1)
def match(command: Command) -> bool:
    output = command.output or ""
    return "no such subcommand" in output.lower() and "Did you mean" in output


def get_new_command(command: Command) -> str:
    broken = command.script_parts[1]
    fix = re.findall(r"Did you mean `([^`]*)`", command.output or "")[0]
    return replace_argument(command.script, broken, fix)
