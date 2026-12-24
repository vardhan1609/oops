from __future__ import annotations

import re

from ..types import Command
from ..utils import for_app

warning_regex = re.compile(r"Warning: (?:.(?!is ))+ is already installed and up-to-date")
message_regex = re.compile(r"To reinstall (?:(?!, ).)+, run `brew reinstall [^`]+`")


@for_app("brew", at_least=2)
def match(command: Command) -> bool:
    output = command.output or ""
    return (
        "install" in command.script
        and bool(warning_regex.search(output))
        and bool(message_regex.search(output))
    )


def get_new_command(command: Command) -> str:
    return command.script.replace("install", "reinstall")
