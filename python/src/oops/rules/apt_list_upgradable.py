from __future__ import annotations

from ..specific.apt import apt_available
from ..specific.sudo import sudo_support
from ..types import Command
from ..utils import for_app

enabled_by_default = apt_available


@sudo_support
@for_app("apt")
def match(command: Command) -> bool:
    return "apt list --upgradable" in (command.output or "")


@sudo_support
def get_new_command(command: Command) -> str:
    return "apt list --upgradable"
