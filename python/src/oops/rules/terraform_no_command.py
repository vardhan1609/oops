from __future__ import annotations

import re

from ..types import Command
from ..utils import for_app

MISTAKE = r'(?<=Terraform has no command named ")([^"]+)(?="\.)'
FIX = r'(?<=Did you mean ")([^"]+)(?="\?)'


@for_app("terraform")
def match(command: Command) -> bool:
    output = command.output or ""
    return bool(re.search(MISTAKE, output) and re.search(FIX, output))


def get_new_command(command: Command) -> str:
    output = command.output or ""
    mistake = re.search(MISTAKE, output)
    fix = re.search(FIX, output)
    assert mistake is not None and fix is not None
    return command.script.replace(mistake.group(0), fix.group(0))
