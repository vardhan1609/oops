"""Platform-specific terminal, opener, and console initialization helpers."""

from __future__ import annotations

import sys

if sys.platform == "win32":
    from .win32 import Path, get_key, init_output, open_command
else:
    from .unix import Path, get_key, init_output, open_command

__all__ = ["Path", "get_key", "init_output", "open_command"]
