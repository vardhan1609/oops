from __future__ import annotations

import re

from ..types import Command
from ..utils import for_app, replace_command


@for_app("tmux")
def match(command: Command) -> bool:
    output = command.output or ""
    return "ambiguous command:" in output and "could be:" in output


def get_new_command(command: Command) -> list[str]:
    cmd = re.match(r"ambiguous command: (.*), could be: (.*)", command.output or "")
    assert cmd is not None
    old_cmd = cmd.group(1)
    suggestions = [c.strip() for c in cmd.group(2).split(",")]
    return replace_command(command, old_cmd, suggestions)
