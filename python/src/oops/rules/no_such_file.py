from __future__ import annotations

import re

from ..shells import shell
from ..types import Command

patterns = (
    r"mv: cannot move '[^']*' to '([^']*)': No such file or directory",
    r"mv: cannot move '[^']*' to '([^']*)': Not a directory",
    r"cp: cannot create regular file '([^']*)': No such file or directory",
    r"cp: cannot create regular file '([^']*)': Not a directory",
)


def match(command: Command) -> bool:
    output = command.output or ""
    return any(re.search(pattern, output) for pattern in patterns)


def get_new_command(command: Command) -> str | None:
    output = command.output or ""
    for pattern in patterns:
        found = re.findall(pattern, output)
        if found:
            file_path = found[0]
            target_dir = file_path[: file_path.rfind("/")]
            return shell.and_(f"mkdir -p {target_dir}", command.script)
    return None
