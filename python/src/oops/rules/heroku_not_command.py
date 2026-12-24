from __future__ import annotations

import re

from ..types import Command
from ..utils import for_app


@for_app("heroku")
def match(command: Command) -> bool:
    return "Run heroku _ to run" in (command.output or "")


def get_new_command(command: Command) -> str:
    return str(re.findall(r"Run heroku _ to run ([^.]*)", command.output or "")[0])
