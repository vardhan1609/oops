from __future__ import annotations

import re

from ..types import Command
from ..utils import for_app, get_close_matches, replace_command


def _get_failed_lifecycle(command: Command) -> re.Match[str] | None:
    return re.search(r'\[ERROR\] Unknown lifecycle phase "(.+)"', command.output or "")


def _get_available_lifecycles(command: Command) -> re.Match[str] | None:
    return re.search(
        r"Available lifecycle phases are: (.+) -> \[Help 1\]", command.output or ""
    )


@for_app("mvn")
def match(command: Command) -> bool:
    return bool(_get_available_lifecycles(command) and _get_failed_lifecycle(command))


def get_new_command(command: Command) -> list[str]:
    failed = _get_failed_lifecycle(command)
    available = _get_available_lifecycles(command)
    if available and failed:
        selected = get_close_matches(failed.group(1), available.group(1).split(", "))
        return replace_command(command, failed.group(1), selected)
    return []
