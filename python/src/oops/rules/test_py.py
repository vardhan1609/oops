from __future__ import annotations

from ..types import Command

RULE_NAME = "test.py"
priority = 900


def match(command: Command) -> bool:
    return command.script == "test.py" and "not found" in (command.output or "")


def get_new_command(command: Command) -> str:
    return "pytest"
