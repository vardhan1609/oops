from __future__ import annotations

import re

from ..types import Command
from ..utils import replace_command


def match(command: Command) -> bool:
    output = command.output or ""
    return (
        re.search(r"([^:]*): Unknown command.*", output) is not None
        and re.search(r"Did you mean ([^?]*)?", output) is not None
    )


def get_new_command(command: Command) -> list[str]:
    output = command.output or ""
    broken_cmd = re.findall(r"([^:]*): Unknown command.*", output)[0]
    matched = re.findall(r"Did you mean ([^?]*)?", output)
    return replace_command(command, broken_cmd, matched)
