from __future__ import annotations

import re

from ..types import Command
from ..utils import for_app


@for_app("heroku")
def match(command: Command) -> bool:
    return "https://devcenter.heroku.com/articles/multiple-environments" in (command.output or "")


def get_new_command(command: Command) -> list[str]:
    apps = re.findall(r"([^ ]*) \([^)]*\)", command.output or "")
    return [f"{command.script} --app {app}" for app in apps]
