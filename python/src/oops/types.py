"""Core domain models: Command, Rule, and CorrectedCommand."""

from __future__ import annotations

import inspect
import os
import sys
from collections.abc import AsyncIterator, Callable, Iterable, Iterator
from pathlib import Path
from typing import Any

from . import logs
from .conf import load_source, settings
from .const import ALL_ENABLED, DEFAULT_PRIORITY
from .exceptions import EmptyCommandError
from .output_readers import get_output, get_output_async
from .shells import shell
from .utils import format_raw_script, get_alias


async def _maybe_await(value: Any) -> Any:
    """Await coroutine/awaitable values transparently."""
    if inspect.isawaitable(value):
        return await value
    return value


class Command:
    """Command and captured output that rules inspect."""

    def __init__(self, script: str, output: str | None) -> None:
        self.script = script
        self.output = output

    @property
    def stdout(self) -> str | None:
        logs.warn("`stdout` is deprecated, please use `output` instead")
        return self.output

    @property
    def stderr(self) -> str | None:
        logs.warn("`stderr` is deprecated, please use `output` instead")
        return self.output

    @property
    def script_parts(self) -> list[str]:
        if not hasattr(self, "_script_parts"):
            try:
                self._script_parts = list(shell.split_command(self.script))
            except Exception:
                logs.debug(f"Can't split command script {self} because:\n {sys.exc_info()}")
                self._script_parts = []
        return list(self._script_parts)

    def __eq__(self, other: object) -> bool:
        if isinstance(other, Command):
            return (self.script, self.output) == (other.script, other.output)
        return False

    def __repr__(self) -> str:
        return f"Command(script={self.script}, output={self.output})"

    def update(self, **kwargs: Any) -> Command:
        """Return a new `Command` with replaced fields."""
        kwargs.setdefault("script", self.script)
        kwargs.setdefault("output", self.output)
        return Command(**kwargs)

    @classmethod
    def from_raw_script(cls, raw_script: Iterable[str]) -> Command:
        """Construct a `Command` by expanding shell aliases and capturing output."""
        script = format_raw_script(raw_script)
        if not script:
            raise EmptyCommandError("Empty command")

        expanded = shell.from_shell(script)
        output = get_output(script, expanded)
        return cls(expanded, output)

    @classmethod
    async def from_raw_script_async(cls, raw_script: Iterable[str]) -> Command:
        """Async variant of `from_raw_script`."""
        script = format_raw_script(raw_script)
        if not script:
            raise EmptyCommandError("Empty command")

        expanded = shell.from_shell(script)
        output = await get_output_async(script, expanded)
        return cls(expanded, output)


class Rule:
    """Rule definition capable of matching commands and generating corrections."""

    def __init__(
        self,
        name: str,
        match: Callable[[Command], Any],
        get_new_command: Callable[[Command], Any],
        enabled_by_default: bool = True,
        side_effect: Callable[[Command, str], Any] | None = None,
        priority: int = DEFAULT_PRIORITY,
        requires_output: bool = True,
    ) -> None:
        self.name = name
        self.match = match
        self.get_new_command = get_new_command
        self.enabled_by_default = enabled_by_default
        self.side_effect = side_effect
        self.priority = priority
        self.requires_output = requires_output

    def __eq__(self, other: object) -> bool:
        if isinstance(other, Rule):
            return (
                self.name,
                self.match,
                self.get_new_command,
                self.enabled_by_default,
                self.side_effect,
                self.priority,
                self.requires_output,
            ) == (
                other.name,
                other.match,
                other.get_new_command,
                other.enabled_by_default,
                other.side_effect,
                other.priority,
                other.requires_output,
            )
        return False

    def __repr__(self) -> str:
        return (
            f"Rule(name={self.name}, match={self.match}, "
            f"get_new_command={self.get_new_command}, "
            f"enabled_by_default={self.enabled_by_default}, "
            f"side_effect={self.side_effect}, priority={self.priority}, "
            f"requires_output={self.requires_output})"
        )

    @classmethod
    def from_path(cls, path: Path) -> Rule | None:
        """Load a `Rule` from a Python module file path."""
        stem = path.stem
        try:
            rule_module = load_source(stem, str(path))
        except Exception as exc:
            # Check exclude_rules against stem before failing unless overridden
            if stem in (settings.exclude_rules or []):
                logs.debug(f"Ignoring excluded rule: {stem}")
                return None
            logs.exception(f"Rule {stem} failed to load ({exc})", sys.exc_info())
            return None

        name = str(getattr(rule_module, "RULE_NAME", stem))
        if name in (settings.exclude_rules or []):
            logs.debug(f"Ignoring excluded rule: {name}")
            return None

        with logs.debug_time(f"Importing rule: {name};"):
            priority = int(getattr(rule_module, "priority", DEFAULT_PRIORITY))
            priorities = settings.priority or {}
            return cls(
                name=name,
                match=rule_module.match,
                get_new_command=rule_module.get_new_command,
                enabled_by_default=bool(getattr(rule_module, "enabled_by_default", True)),
                side_effect=getattr(rule_module, "side_effect", None),
                priority=int(priorities.get(name, priority)),
                requires_output=bool(getattr(rule_module, "requires_output", True)),
            )

    @property
    def is_enabled(self) -> bool:
        """Return True when rule is active under current settings."""
        configured_rules = settings.rules or []
        return self.name in configured_rules or (
            self.enabled_by_default and ALL_ENABLED in configured_rules
        )

    def is_match(self, command: Command) -> bool:
        """Evaluate rule predicate synchronously."""
        if command.output is None and self.requires_output:
            return False
        try:
            with logs.debug_time(f"Trying rule: {self.name};"):
                return bool(self.match(command))
        except Exception:
            logs.rule_failed(self, sys.exc_info())
            return False

    async def is_match_async(self, command: Command) -> bool:
        """Evaluate rule predicate asynchronously (supporting both sync and async match)."""
        if command.output is None and self.requires_output:
            return False
        try:
            with logs.debug_time(f"Trying rule: {self.name};"):
                result = await _maybe_await(self.match(command))
                return bool(result)
        except Exception:
            logs.rule_failed(self, sys.exc_info())
            return False

    def _yield_corrected(self, new_commands: Any) -> Iterator[CorrectedCommand]:
        if new_commands is None:
            return
        if not isinstance(new_commands, list):
            new_commands = (new_commands,)
        for idx, new_command in enumerate(new_commands):
            if new_command:
                yield CorrectedCommand(
                    script=str(new_command),
                    side_effect=self.side_effect,
                    priority=(idx + 1) * self.priority,
                )

    def get_corrected_commands(self, command: Command) -> Iterator[CorrectedCommand]:
        """Yield candidate `CorrectedCommand` instances synchronously."""
        new_commands = self.get_new_command(command)
        yield from self._yield_corrected(new_commands)

    async def get_corrected_commands_async(
        self, command: Command
    ) -> AsyncIterator[CorrectedCommand]:
        """Yield candidate `CorrectedCommand` instances asynchronously."""
        new_commands = await _maybe_await(self.get_new_command(command))
        for item in self._yield_corrected(new_commands):
            yield item


class CorrectedCommand:
    """Candidate fixed command produced by a matched rule."""

    def __init__(
        self,
        script: str,
        side_effect: Callable[[Command, str], Any] | None,
        priority: int,
    ) -> None:
        self.script = script
        self.side_effect = side_effect
        self.priority = priority

    def __eq__(self, other: object) -> bool:
        """Ignore `priority` for deduplication across multiple rules."""
        if isinstance(other, CorrectedCommand):
            return (other.script, other.side_effect) == (self.script, self.side_effect)
        return False

    def __hash__(self) -> int:
        return hash((self.script, self.side_effect))

    def __repr__(self) -> str:
        return (
            f"CorrectedCommand(script={self.script}, "
            f"side_effect={self.side_effect}, priority={self.priority})"
        )

    def _get_script(self) -> str:
        if settings.repeat:
            debug_flag = "--debug " if settings.debug else ""
            repeat_cmd = (
                f"{get_alias()} --repeat {debug_flag}"
                f"--force-command {shell.quote(self.script)}"
            )
            return shell.or_(self.script, repeat_cmd)
        return self.script

    def run(self, old_cmd: Command) -> None:
        """Execute side effect, update history, and emit final script to stdout."""
        if self.side_effect:
            self.side_effect(old_cmd, self.script)
        if settings.alter_history:
            shell.put_to_history(self.script)
        logs.debug(f"PYTHONIOENCODING: {os.environ.get('PYTHONIOENCODING', '!!not-set!!')}")
        sys.stdout.write(self._get_script())

    async def run_async(self, old_cmd: Command) -> None:
        """Async variant supporting async `side_effect` callables."""
        if self.side_effect:
            await _maybe_await(self.side_effect(old_cmd, self.script))
        if settings.alter_history:
            shell.put_to_history(self.script)
        logs.debug(f"PYTHONIOENCODING: {os.environ.get('PYTHONIOENCODING', '!!not-set!!')}")
        sys.stdout.write(self._get_script())
