"""Sudo prefix stripping/restoring decorator."""

from __future__ import annotations

import inspect
from collections.abc import Callable
from functools import wraps
from typing import Any, TypeVar

F = TypeVar("F", bound=Callable[..., Any])


def _wrap_sudo_result(result: Any) -> Any:
    if result and isinstance(result, str):
        return f"sudo {result}"
    if isinstance(result, list):
        return [f"sudo {x}" for x in result]
    return result


def sudo_support(fn: F) -> F:
    """Strip leading `sudo ` before invoking `fn` and re-prepend it to returned scripts."""
    if inspect.iscoroutinefunction(fn):

        @wraps(fn)
        async def async_wrapper(command: Any) -> Any:
            if not command.script.startswith("sudo "):
                return await fn(command)
            result = await fn(command.update(script=command.script[5:]))
            return _wrap_sudo_result(result)

        return async_wrapper  # type: ignore[return-value]

    @wraps(fn)
    def wrapper(command: Any) -> Any:
        if not command.script.startswith("sudo "):
            return fn(command)
        result = fn(command.update(script=command.script[5:]))
        return _wrap_sudo_result(result)

    return wrapper  # type: ignore[return-value]
