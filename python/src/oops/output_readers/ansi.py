"""Pure-Python VT/ANSI terminal rendering with optional `pyte` acceleration."""

from __future__ import annotations

import re
from shutil import get_terminal_size

_ANSI_CSI_RE = re.compile(r"\x1b\[[0-?]*[ -/]*[@-~]")
_ANSI_OSC_RE = re.compile(r"\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)")
_ANSI_SINGLE_RE = re.compile(r"\x1b[@-Z\\-_]")


def render_terminal_lines(lines: list[str]) -> list[str]:
    """Render terminal lines via `pyte` if installed, else strip ANSI/control sequences cleanly."""
    try:
        import pyte  # type: ignore[import-not-found]

        cols = max(1, get_terminal_size().columns)
        screen = pyte.Screen(cols, max(1, len(lines)))
        stream = pyte.Stream(screen)
        stream.feed("\n".join(lines))
        return list(screen.display)
    except ImportError:
        cleaned: list[str] = []
        for raw_line in lines:
            text = _ANSI_OSC_RE.sub("", raw_line)
            text = _ANSI_CSI_RE.sub("", text)
            text = _ANSI_SINGLE_RE.sub("", text)
            text = re.sub(r"\r?\n$", "", text)
            if "\r" in text:
                text = text.split("\r")[-1]
            # Handle simple backspace overwrites
            chars: list[str] = []
            for ch in text:
                if ch == "\b":
                    if chars:
                        chars.pop()
                else:
                    chars.append(ch)
            cleaned.append("".join(chars))
        return cleaned
