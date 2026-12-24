from __future__ import annotations

import re

from ..specific.sudo import sudo_support
from ..types import Command
from ..utils import for_app, replace_argument


@sudo_support
@for_app("pip", "pip2", "pip3")
def match(command: Command) -> bool:
    output = command.output or ""
    return "pip" in command.script and "unknown command" in output and "maybe you meant" in output


def get_new_command(command: Command) -> str:
    output = command.output or ""
    broken_cmd = re.findall(r'ERROR: unknown command "([^"]+)"', output)[0]
    new_cmd = re.findall(r'maybe you meant "([^"]+)"', output)[0]
    return replace_argument(command.script, broken_cmd, new_cmd)
