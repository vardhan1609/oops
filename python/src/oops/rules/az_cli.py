from __future__ import annotations

import re

from ..types import Command
from ..utils import for_app, replace_argument

INVALID_CHOICE = r"(?=az)(?:.*): '(.*)' is not in the '.*' command group."
OPTIONS = r"^The most similar choice to '.*' is:\n\s*(.*)$"


@for_app("az")
def match(command: Command) -> bool:
    output = command.output or ""
    return "is not in the" in output and "command group" in output


def get_new_command(command: Command) -> list[str]:
    output = command.output or ""
    mistake_match = re.search(INVALID_CHOICE, output)
    if not mistake_match:
        return []
    mistake = mistake_match.group(1)
    options = re.findall(OPTIONS, output, flags=re.MULTILINE)
    return [replace_argument(command.script, mistake, option) for option in options]
