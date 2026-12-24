from __future__ import annotations

from ..shells import shell
from ..types import Command
from ..utils import for_app


@for_app("tsuru")
def match(command: Command) -> bool:
    output = command.output or ""
    return "not authenticated" in output and "session has expired" in output


def get_new_command(command: Command) -> str:
    return shell.and_("tsuru login", command.script)
