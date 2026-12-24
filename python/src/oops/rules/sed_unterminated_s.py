from __future__ import annotations

import shlex

from ..shells import shell
from ..types import Command
from ..utils import for_app


@for_app("sed")
def match(command: Command) -> bool:
    return "unterminated `s' command" in (command.output or "")


def get_new_command(command: Command) -> str:
    script = shlex.split(command.script)
    for i, part in enumerate(script):
        if part.startswith(("s/", "-es/")) and part[-1] != "/":
            script[i] += "/"
    return " ".join(shell.quote(p) for p in script)
