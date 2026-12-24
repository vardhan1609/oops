from __future__ import annotations

import re

from ..shells import shell
from ..specific.git import git_support
from ..types import Command


@git_support
def match(command: Command) -> bool:
    return bool(re.search(r"src refspec \w+ does not match any", command.output or ""))


def get_new_command(command: Command) -> str:
    return shell.and_('git commit -m "Initial commit"', command.script)
