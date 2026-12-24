from __future__ import annotations

import re

from ..types import Command
from ..utils import for_app, replace_argument


@for_app("composer")
def match(command: Command) -> bool:
    output = (command.output or "").lower()
    return (
        "did you mean this?" in output
        or "did you mean one of these?" in output
        or ("install" in command.script_parts and "composer require" in output)
    )


def get_new_command(command: Command) -> str:
    output = command.output or ""
    if "install" in command.script_parts and "composer require" in output.lower():
        return replace_argument(command.script, "install", "require")

    broken_cmd = re.findall(r'Command "([^\']*)" is not defined', output)[0]
    new_cmd = re.findall(r"Did you mean this\?[^\n]*\n\s*([^\n]*)", output)
    if not new_cmd:
        new_cmd = re.findall(r"Did you mean one of these\?[^\n]*\n\s*([^\n]*)", output)
    return replace_argument(command.script, broken_cmd, new_cmd[0].strip())
