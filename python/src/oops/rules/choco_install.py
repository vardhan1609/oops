from __future__ import annotations

from ..specific.choco import choco_available, get_choco_package_arg
from ..types import Command
from ..utils import for_app

enabled_by_default = choco_available


@for_app("choco", "cinst")
def match(command: Command) -> bool:
    return (
        (command.script.startswith("choco install") or "cinst" in command.script_parts)
        and "Installing the following packages" in (command.output or "")
    )


def get_new_command(command: Command) -> str | list[str]:
    pkg = get_choco_package_arg(command.script_parts)
    if pkg:
        return command.script.replace(pkg, pkg + ".install")
    return []
