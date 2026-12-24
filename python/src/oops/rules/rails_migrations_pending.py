from __future__ import annotations

import re

from ..shells import shell
from ..types import Command

SUGGESTION_REGEX = r"To resolve this issue, run:\s+(.*?)\n"


def match(command: Command) -> bool:
    return "Migrations are pending. To resolve this issue, run:" in (command.output or "")


def get_new_command(command: Command) -> str:
    matched = re.search(SUGGESTION_REGEX, command.output or "")
    assert matched is not None
    return shell.and_(matched.group(1), command.script)
