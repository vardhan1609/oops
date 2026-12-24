from __future__ import annotations

import re

from ..types import Command
from ..utils import cache, for_app, replace_argument, replace_command, which
from ._helpers import run_command_lines

supported_apps = ("goenv", "nodenv", "pyenv", "rbenv")
enabled_by_default = any(which(a) for a in supported_apps)

COMMON_TYPOS: dict[str, list[str]] = {
    "list": ["versions", "install --list"],
    "remove": ["uninstall"],
}


@for_app(*supported_apps, at_least=1)
def match(command: Command) -> bool:
    return "env: no such command " in (command.output or "")


def get_app_commands(app: str) -> list[str]:
    return [line.strip() for line in run_command_lines([app, "commands"]) if line.strip()]


def get_new_command(command: Command) -> list[str]:
    broken = re.findall(r"env: no such command ['`]([^']*)'", command.output or "")[0]
    matched = [
        replace_argument(command.script, broken, common_typo)
        for common_typo in COMMON_TYPOS.get(broken, [])
    ]

    app = command.script_parts[0]
    app_commands = cache(which(app))(get_app_commands)(app)
    matched.extend(replace_command(command, broken, app_commands))
    return matched
