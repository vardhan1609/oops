from __future__ import annotations

import re

from ..shells import shell
from ..specific.sudo import sudo_support
from ..types import Command
from ..utils import for_app
from ._helpers import cd_failure_match


@sudo_support
@for_app("cd")
def match(command: Command) -> bool:
    return cd_failure_match(command)


@sudo_support
def get_new_command(command: Command) -> str:
    repl = shell.and_(r"mkdir -p \1", r"cd \1")
    return re.sub(r"^cd (.*)", repl, command.script)
