from __future__ import annotations

import re

from ..types import Command
from ..utils import for_app

regex = re.compile(r'Run "(.*)" instead')


@for_app("yarn", at_least=1)
def match(command: Command) -> bool:
    return bool(regex.findall(command.output or ""))


def get_new_command(command: Command) -> str:
    return str(regex.findall(command.output or "")[0])
