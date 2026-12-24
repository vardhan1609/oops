from __future__ import annotations

import re

from ..shells import shell
from ..specific.nix import nix_available
from ..types import Command

regex = re.compile(r"nix-env -iA ([^\s]*)")
enabled_by_default = nix_available


def match(command: Command) -> bool:
    return bool(regex.findall(command.output or ""))


def get_new_command(command: Command) -> str:
    name = regex.findall(command.output or "")[0]
    return shell.and_(f"nix-env -iA {name}", command.script)
