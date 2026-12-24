from __future__ import annotations

from ..types import Command
from ..utils import eager, for_app, replace_command
from ._helpers import run_command_lines


@for_app("ifconfig")
def match(command: Command) -> bool:
    return "error fetching interface information: Device not found" in (command.output or "")


@eager
def _get_possible_interfaces():
    for line in run_command_lines(["ifconfig", "-a"]):
        if line and not line.startswith(" "):
            yield line.split(" ")[0]


def get_new_command(command: Command) -> list[str]:
    interface = (command.output or "").split(" ")[0][:-1]
    return replace_command(command, interface, _get_possible_interfaces())
