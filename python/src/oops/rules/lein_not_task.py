from __future__ import annotations

import re

from ..specific.sudo import sudo_support
from ..types import Command
from ..utils import for_app, get_all_matched_commands, replace_command


@sudo_support
@for_app("lein")
def match(command: Command) -> bool:
    output = command.output or ""
    return (
        command.script.startswith("lein")
        and "is not a task. See 'lein help'" in output
        and "Did you mean this?" in output
    )


@sudo_support
def get_new_command(command: Command) -> list[str]:
    output = command.output or ""
    broken_cmd = re.findall(r"'([^']*)' is not a task", output)[0]
    new_cmds = get_all_matched_commands(output, "Did you mean this?")
    return replace_command(command, broken_cmd, new_cmds)
