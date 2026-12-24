from __future__ import annotations

import re

from ..specific.dnf import dnf_available
from ..specific.sudo import sudo_support
from ..types import Command
from ..utils import for_app, replace_command
from ._helpers import run_command_lines

regex = re.compile(r"No such command: (.*)\.")
enabled_by_default = dnf_available


@sudo_support
@for_app("dnf")
def match(command: Command) -> bool:
    return "no such command" in (command.output or "").lower()


def _parse_operations(help_text: str) -> list[str]:
    return re.findall(r"^([a-z-]+) +", help_text, re.MULTILINE)


def _get_operations() -> list[str]:
    return _parse_operations("\n".join(run_command_lines(["dnf", "--help"])))


@sudo_support
def get_new_command(command: Command) -> list[str]:
    misspelled = regex.findall(command.output or "")[0]
    return replace_command(command, misspelled, _get_operations())
