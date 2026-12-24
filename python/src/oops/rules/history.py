from __future__ import annotations

from ..types import Command
from ..utils import get_close_matches, get_closest, get_valid_history_without_current

priority = 9999


def match(command: Command) -> bool:
    return bool(get_close_matches(command.script, get_valid_history_without_current(command)))


def get_new_command(command: Command) -> str | None:
    return get_closest(command.script, get_valid_history_without_current(command))
