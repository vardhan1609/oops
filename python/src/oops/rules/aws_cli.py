from __future__ import annotations

import re

from ..types import Command
from ..utils import for_app, replace_argument

INVALID_CHOICE = r"(?<=Invalid choice: ')(.*)(?=', maybe you meant:)"
OPTIONS = r"^\s*\*\s(.*)"


@for_app("aws")
def match(command: Command) -> bool:
    output = command.output or ""
    return "usage:" in output and "maybe you meant:" in output


def get_new_command(command: Command) -> list[str]:
    output = command.output or ""
    mistake_match = re.search(INVALID_CHOICE, output)
    if not mistake_match:
        return []
    mistake = mistake_match.group(0)
    options = re.findall(OPTIONS, output, flags=re.MULTILINE)
    return [replace_argument(command.script, mistake, option) for option in options]
