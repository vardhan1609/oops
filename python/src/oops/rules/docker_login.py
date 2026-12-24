from __future__ import annotations

from ..shells import shell
from ..types import Command
from ..utils import for_app


@for_app("docker")
def match(command: Command) -> bool:
    output = command.output or ""
    return (
        "docker" in command.script
        and "access denied" in output
        and "may require 'docker login'" in output
    )


def get_new_command(command: Command) -> str:
    return shell.and_("docker login", command.script)
