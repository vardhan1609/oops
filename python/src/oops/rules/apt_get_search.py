from __future__ import annotations

import re

from ..specific.apt import apt_available
from ..types import Command
from ..utils import for_app

enabled_by_default = apt_available


@for_app("apt-get")
def match(command: Command) -> bool:
    return command.script.startswith("apt-get search")


def get_new_command(command: Command) -> str:
    return re.sub(r"^apt-get", "apt-cache", command.script)
