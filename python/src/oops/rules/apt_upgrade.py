from __future__ import annotations

from ..specific.apt import apt_available
from ..specific.sudo import sudo_support
from ..types import Command
from ..utils import for_app

enabled_by_default = apt_available


@sudo_support
@for_app("apt")
def match(command: Command) -> bool:
    return (
        command.script == "apt list --upgradable"
        and len((command.output or "").strip().split("\n")) > 1
    )


@sudo_support
def get_new_command(command: Command) -> str:
    return "apt upgrade"
