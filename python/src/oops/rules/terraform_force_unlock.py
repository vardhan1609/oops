from __future__ import annotations

import re

from ..shells import shell
from ..types import Command
from ..utils import for_app

_LOCK_ID_RE = re.compile(r"^\s*ID:\s+([0-9a-fA-F-]+)\s*$", re.MULTILINE)


@for_app("terraform")
def match(command: Command) -> bool:
    output = command.output or ""
    return "error acquiring the state lock" in output.lower() and _LOCK_ID_RE.search(output) is not None


def get_new_command(command: Command) -> list[str]:
    matched = _LOCK_ID_RE.search(command.output or "")
    if not matched:
        return []
    lock_id = matched.group(1)
    return [
        shell.and_(f"terraform force-unlock {lock_id}", command.script),
        shell.and_(f"terraform force-unlock -force {lock_id}", command.script),
    ]
