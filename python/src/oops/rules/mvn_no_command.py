from __future__ import annotations

from ..types import Command
from ..utils import for_app


@for_app("mvn")
def match(command: Command) -> bool:
    return "No goals have been specified for this build" in (command.output or "")


def get_new_command(command: Command) -> list[str]:
    return [f"{command.script} clean package", f"{command.script} clean install"]
