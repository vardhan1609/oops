"""Git alias expansion and hub support decorator."""

from __future__ import annotations

import inspect
import re
from collections.abc import Callable
from functools import wraps
from typing import Any, TypeVar

from ..shells import shell
from ..utils import is_app

F = TypeVar("F", bound=Callable[..., Any])


def _expand_git_command(command: Any) -> Any:
    if command.output and "trace: alias expansion:" in command.output:
        search = re.search(
            r"trace: alias expansion: ([^ ]*) => ([^\n]*)", command.output
        )
        if search:
            alias = search.group(1)
            expansion = " ".join(
                shell.quote(part) for part in shell.split_command(search.group(2))
            )
            new_script = re.sub(rf"\b{re.escape(alias)}\b", expansion, command.script)
            return command.update(script=new_script)
    return command


def git_support(fn: F) -> F:
    """Resolve git aliases and gate rules to `git` / `hub` invocations."""
    if inspect.iscoroutinefunction(fn):

        @wraps(fn)
        async def async_wrapper(command: Any) -> Any:
            if not is_app(command, "git", "hub"):
                return False
            return await fn(_expand_git_command(command))

        return async_wrapper  # type: ignore[return-value]

    @wraps(fn)
    def wrapper(command: Any) -> Any:
        if not is_app(command, "git", "hub"):
            return False
        return fn(_expand_git_command(command))

    return wrapper  # type: ignore[return-value]
