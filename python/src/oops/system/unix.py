"""POSIX system backend."""

from __future__ import annotations

import shutil
import sys
from pathlib import Path
from typing import Any

import colorama

from .. import const
from ..exceptions import UnsupportedPlatformError

init_output = colorama.init


def getch() -> str:
    """Read a single raw character from stdin."""
    if sys.platform == "win32":
        raise UnsupportedPlatformError("unix.getch is only supported on POSIX systems")
    import termios
    import tty

    fd = sys.stdin.fileno()
    old = termios.tcgetattr(fd)
    try:
        tty.setraw(fd)
        return sys.stdin.read(1)
    finally:
        termios.tcsetattr(fd, termios.TCSADRAIN, old)


def get_key() -> str | Any:
    """Read a single logical keypress (including ANSI arrow sequences)."""
    ch = getch()

    if ch in const.KEY_MAPPING:
        return const.KEY_MAPPING[ch]
    if ch == "\x1b":
        next_ch = getch()
        if next_ch == "[":
            last_ch = getch()
            if last_ch == "A":
                return const.KEY_UP
            if last_ch == "B":
                return const.KEY_DOWN
    return ch


def open_command(arg: str) -> str:
    """Return platform-appropriate command to open a URL or path."""
    if shutil.which("xdg-open"):
        return f"xdg-open {arg}"
    return f"open {arg}"


__all__ = ["Path", "getch", "get_key", "init_output", "open_command"]
