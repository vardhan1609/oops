from __future__ import annotations

import re

from ..types import Command
from ..utils import for_app

_MISSING_WS_RE = re.compile(r'Workspace "([^"]+)" does not exist')
_EXISTS_WS_RE = re.compile(r'Workspace "([^"]+)" already exists')


@for_app("terraform")
def match(command: Command) -> bool:
    output = command.output or ""
    return _MISSING_WS_RE.search(output) is not None or _EXISTS_WS_RE.search(output) is not None


def get_new_command(command: Command) -> str:
    output = command.output or ""
    missing = _MISSING_WS_RE.search(output)
    if missing:
        return f"terraform workspace new {missing.group(1)}"
    exists = _EXISTS_WS_RE.search(output)
    if exists:
        return f"terraform workspace select {exists.group(1)}"
    return command.script
