"""Output capture strategy selector (sync and async)."""

from __future__ import annotations

from ..conf import settings
from . import read_log, rerun, shell_logger


def get_output(script: str, expanded: str) -> str | None:
    """Capture stdout/stderr of `script` using shell logger, instant log, or rerun."""
    if shell_logger.is_available():
        return shell_logger.get_output(script)
    if settings.instant_mode:
        return read_log.get_output(script)
    return rerun.get_output(script, expanded)


async def get_output_async(script: str, expanded: str) -> str | None:
    """Async variant of `get_output`."""
    if shell_logger.is_available():
        return shell_logger.get_output(script)
    if settings.instant_mode:
        return read_log.get_output(script)
    return await rerun.get_output_async(script, expanded)


__all__ = ["get_output", "get_output_async", "read_log", "rerun", "shell_logger"]
