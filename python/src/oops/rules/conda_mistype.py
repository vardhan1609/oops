from __future__ import annotations

import re

from ..types import Command
from ..utils import for_app, replace_command


@for_app("conda")
def match(command: Command) -> bool:
    return "Did you mean 'conda" in (command.output or "")


def get_new_command(command: Command) -> list[str]:
    found = re.findall(r"'conda ([^']*)'", command.output or "")
    broken_cmd, correct_cmd = found[0], found[1]
    return replace_command(command, broken_cmd, [correct_cmd])
