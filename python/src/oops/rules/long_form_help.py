from __future__ import annotations

import re

from ..types import Command
from ..utils import replace_argument

help_regex = r"(?:Run|Try) '([^']+)'(?: or '[^']+')? for (?:details|more information)."
enabled_by_default = True
priority = 5000


def match(command: Command) -> bool:
    output = command.output or ""
    return re.search(help_regex, output, re.I) is not None or "--help" in output


def get_new_command(command: Command) -> str:
    output = command.output or ""
    if re.search(help_regex, output) is not None:
        match_obj = re.search(help_regex, output, re.I)
        if match_obj:
            return match_obj.group(1)
    return replace_argument(command.script, "-h", "--help")
