from __future__ import annotations

import re

from ..shells import shell
from ..types import Command

MISSING_MODULE = r"ModuleNotFoundError: No module named '([^']+)'"


def match(command: Command) -> bool:
    return "ModuleNotFoundError: No module named '" in (command.output or "")


def get_new_command(command: Command) -> str:
    missing_module = re.findall(MISSING_MODULE, command.output or "")[0]
    return shell.and_(f"pip install {missing_module}", command.script)
