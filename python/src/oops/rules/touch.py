from __future__ import annotations

import re

from ..shells import shell
from ..types import Command
from ..utils import for_app


@for_app("touch")
def match(command: Command) -> bool:
    return "No such file or directory" in (command.output or "")


def get_new_command(command: Command) -> str:
    path = re.findall(r"touch: (?:cannot touch ')?(.+)/.+'?:", command.output or "")[0]
    return shell.and_(f"mkdir -p {path}", command.script)
