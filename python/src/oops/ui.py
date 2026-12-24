"""Interactive command selector UI."""

from __future__ import annotations

import sys
from collections.abc import Iterable, Iterator
from typing import Any

from . import const, logs
from .conf import settings
from .exceptions import NoRuleMatchedError
from .system import get_key
from .types import CorrectedCommand
from .utils import get_alias


def read_actions() -> Iterator[Any]:
    """Yield logical UI navigation actions from terminal keypresses."""
    while True:
        key = get_key()
        if key in (const.KEY_UP, const.KEY_CTRL_N, "k", "e"):
            yield const.ACTION_PREVIOUS
        elif key in (const.KEY_DOWN, const.KEY_CTRL_P, "j", "n"):
            yield const.ACTION_NEXT
        elif key in (const.KEY_CTRL_C, "q"):
            yield const.ACTION_ABORT
        elif key in ("\n", "\r"):
            yield const.ACTION_SELECT


class CommandSelector:
    """Circular lazy selector over candidate `CorrectedCommand` items."""

    def __init__(self, commands: Iterable[CorrectedCommand]) -> None:
        self._commands_gen = iter(commands)
        try:
            self._commands: list[CorrectedCommand] = [next(self._commands_gen)]
        except StopIteration as exc:
            raise NoRuleMatchedError("No rule matched the command") from exc
        self._realised = False
        self._index = 0

    def _realise(self) -> None:
        if not self._realised:
            self._commands.extend(self._commands_gen)
            self._realised = True

    def next(self) -> None:
        self._realise()
        self._index = (self._index + 1) % len(self._commands)

    def previous(self) -> None:
        self._realise()
        self._index = (self._index - 1) % len(self._commands)

    @property
    def value(self) -> CorrectedCommand:
        return self._commands[self._index]


def _default_no_match_message() -> str:
    custom = settings.get("no_match_message")
    if custom:
        return str(custom)
    alias = get_alias()
    if alias == "oops":
        return "Oops! No matching fix found"
    return "Nothing found"


def select_command(
    corrected_commands: Iterable[CorrectedCommand],
) -> CorrectedCommand | None:
    """Prompt the user to choose a fix, or select first command immediately."""
    try:
        selector = CommandSelector(corrected_commands)
    except NoRuleMatchedError:
        logs.failed(_default_no_match_message())
        return None

    if not settings.require_confirmation:
        logs.show_corrected_command(selector.value)
        return selector.value

    logs.confirm_text(selector.value)

    for action in read_actions():
        if action == const.ACTION_SELECT:
            sys.stderr.write("\n")
            return selector.value
        if action == const.ACTION_ABORT:
            logs.failed("\nAborted")
            return None
        if action == const.ACTION_PREVIOUS:
            selector.previous()
            logs.confirm_text(selector.value)
        elif action == const.ACTION_NEXT:
            selector.next()
            logs.confirm_text(selector.value)
    return None
