from __future__ import annotations

from ..specific.apt import apt_available
from ..specific.sudo import sudo_support
from ..types import Command
from ..utils import eager, for_app, replace_command
from ._helpers import run_command_lines

enabled_by_default = apt_available


@sudo_support
@for_app("apt", "apt-get", "apt-cache")
def match(command: Command) -> bool:
    return "E: Invalid operation" in (command.output or "")


@eager
def _parse_apt_operations(help_text_lines: list[str]):
    is_commands_list = False
    for raw_line in help_text_lines:
        line = raw_line.strip()
        if is_commands_list and line:
            yield line.split()[0]
        elif line.startswith("Basic commands:") or line.startswith("Most used commands:"):
            is_commands_list = True


@eager
def _parse_apt_get_and_cache_operations(help_text_lines: list[str]):
    is_commands_list = False
    for raw_line in help_text_lines:
        line = raw_line.strip()
        if is_commands_list:
            if not line:
                return
            yield line.split()[0]
        elif line.startswith("Commands:") or line.startswith("Most used commands:"):
            is_commands_list = True


def _get_operations(app: str) -> list[str]:
    lines = run_command_lines([app, "--help"])
    if app == "apt":
        return _parse_apt_operations(lines)
    return _parse_apt_get_and_cache_operations(lines)


@sudo_support
def get_new_command(command: Command) -> list[str]:
    invalid_operation = (command.output or "").split()[-1]
    if invalid_operation == "uninstall":
        return [command.script.replace("uninstall", "remove")]
    operations = _get_operations(command.script_parts[0])
    return replace_command(command, invalid_operation, operations)
