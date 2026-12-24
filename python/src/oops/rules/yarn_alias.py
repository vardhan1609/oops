from __future__ import annotations

import re

from ..types import Command
from ..utils import for_app, replace_argument


@for_app("yarn", at_least=1)
def match(command: Command) -> bool:
    return "Did you mean" in (command.output or "")


def get_new_command(command: Command) -> str:
    broken = command.script_parts[1]
    fix = re.findall(r'Did you mean [`"](?:yarn )?([^`"]*)[`"]', command.output or "")[0]
    return replace_argument(command.script, broken, fix)
