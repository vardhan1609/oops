"""Windows system backend (Python 3.10+ native console compatible)."""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

import colorama

from .. import const
from ..exceptions import UnsupportedPlatformError


def init_output() -> None:
    """Initialize ANSI color translation on Windows without legacy win_unicode_console."""
    just_fix = getattr(colorama, "just_fix_windows_console", None)
    if callable(just_fix):
        just_fix()
    else:
        colorama.init()


def get_key() -> str | Any:
    """Read a single keypress from Windows console via msvcrt."""
    if sys.platform != "win32":
        raise UnsupportedPlatformError("win32.get_key is only supported on Windows")
    import msvcrt

    ch = msvcrt.getwch()
    if ch in ("\x00", "\xe0"):
        ch = msvcrt.getwch()

    if ch in const.KEY_MAPPING:
        return const.KEY_MAPPING[ch]
    if ch == "H":
        return const.KEY_UP
    if ch == "P":
        return const.KEY_DOWN
    return ch


def open_command(arg: str) -> str:
    """Return Windows command to open a URL or path."""
    return f"cmd /c start {arg}"


__all__ = ["Path", "get_key", "init_output", "open_command"]
