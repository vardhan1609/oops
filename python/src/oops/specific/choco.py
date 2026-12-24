"""Chocolatey availability and package helper."""

from __future__ import annotations

from collections.abc import Sequence

from ..utils import which

choco_available = bool(which("choco")) or bool(which("cinst"))


def get_choco_package_arg(script_parts: Sequence[str]) -> str | None:
    """Return the first positional package name argument from a choco/cinst invocation."""
    for part in script_parts:
        if (
            part not in ("choco", "cinst", "install")
            and not part.startswith("-")
            and "=" not in part
            and "/" not in part
        ):
            return part
    return None
