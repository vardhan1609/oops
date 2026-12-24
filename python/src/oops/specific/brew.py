"""Homebrew availability and prefix detection helpers."""

from __future__ import annotations

import os
import subprocess

from ..utils import memoize, which

brew_available = bool(which("brew"))


@memoize
def get_brew_path_prefix() -> str | None:
    """Return Homebrew installation prefix (`brew --prefix`) or known fallback."""
    try:
        prefix = subprocess.check_output(
            ["brew", "--prefix"],
            text=True,
            stderr=subprocess.DEVNULL,
        ).strip()
        if prefix:
            return prefix
    except Exception:
        pass

    for candidate in (
        "/opt/homebrew",
        "/usr/local",
        "/home/linuxbrew/.linuxbrew",
        os.path.expanduser("~/.linuxbrew"),
    ):
        if os.path.isdir(os.path.join(candidate, "Homebrew")) or os.path.isdir(
            os.path.join(candidate, "Library", "Homebrew")
        ):
            return candidate
    return None
