from __future__ import annotations

from ..specific.npm import npm_available
from ..specific.sudo import sudo_support
from ..types import Command
from ..utils import eager, for_app, get_closest, replace_argument

enabled_by_default = npm_available


def _get_wrong_command(script_parts: list[str]) -> str | None:
    commands = [part for part in script_parts[1:] if not part.startswith("-")]
    return commands[0] if commands else None


@sudo_support
@for_app("npm")
def match(command: Command) -> bool:
    parts = command.script_parts
    return (
        bool(parts)
        and parts[0] == "npm"
        and "where <command> is one of:" in (command.output or "")
        and _get_wrong_command(parts) is not None
    )


@eager
def _get_available_commands(stdout: str):
    commands_listing = False
    for line in stdout.split("\n"):
        if line.startswith("where <command> is one of:"):
            commands_listing = True
        elif commands_listing:
            if not line:
                break
            for cmd in line.split(", "):
                stripped = cmd.strip()
                if stripped:
                    yield stripped


def get_new_command(command: Command) -> str:
    npm_commands = _get_available_commands(command.output or "")
    wrong_command = _get_wrong_command(command.script_parts)
    assert wrong_command is not None
    fixed = get_closest(wrong_command, npm_commands) or wrong_command
    return replace_argument(command.script, wrong_command, fixed)
