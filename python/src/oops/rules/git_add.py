from __future__ import annotations

import re
from pathlib import Path

from ..shells import shell
from ..specific.git import git_support
from ..types import Command
from ..utils import memoize


@memoize
def _get_missing_file(command: Command) -> str | None:
    found = re.findall(
        r"error: pathspec '([^']*)' did not match any file\(s\) known to git.",
        command.output or "",
    )
    if found and Path(found[0]).exists():
        return str(found[0])
    return None


@git_support
def match(command: Command) -> bool:
    return "did not match any file(s) known to git." in (command.output or "") and bool(
        _get_missing_file(command)
    )


@git_support
def get_new_command(command: Command) -> str:
    missing_file = _get_missing_file(command)
    return shell.and_(f"git add -- {missing_file}", command.script)
