from __future__ import annotations

import re

from ..specific.sudo import sudo_support
from ..types import Command
from ..utils import for_app, replace_command

no_command = "Error: No such command"
no_website = "hostscli.errors.WebsiteImportError"


@sudo_support
@for_app("hostscli")
def match(command: Command) -> bool:
    output = command.output or ""
    return no_command in output or no_website in output


@sudo_support
def get_new_command(command: Command) -> list[str]:
    output = command.output or ""
    if no_website in output:
        return ["hostscli websites"]

    misspelled = re.findall(r'Error: No such command ".*"', output)[0]
    commands = ["block", "unblock", "websites", "block_all", "unblock_all"]
    return replace_command(command, misspelled, commands)
