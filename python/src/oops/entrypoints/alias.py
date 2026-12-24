"""Alias generation entrypoint."""

from __future__ import annotations

from typing import Any

from ..conf import settings
from ..logs import warn
from ..shells import shell
from ..utils import which


def _get_alias(known_args: Any) -> str:
    alias_name = known_args.alias
    if known_args.enable_experimental_instant_mode:
        if not which("script"):
            warn("Instant mode requires `script` app")
        else:
            return shell.instant_mode_alias(alias_name)
    return shell.app_alias(alias_name)


def print_alias(known_args: Any) -> None:
    """Initialize settings and print shell alias script to stdout."""
    settings.init(known_args)
    print(_get_alias(known_args))
