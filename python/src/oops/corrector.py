"""Rule discovery, loading, matching, and deduplicating corrector engine."""

from __future__ import annotations

import asyncio
import sys
from collections.abc import Iterable, Iterator
from pathlib import Path

from . import logs
from .conf import settings
from .types import Command, CorrectedCommand, Rule


def get_loaded_rules(rules_paths: Iterable[Path]) -> Iterator[Rule]:
    """Yield enabled `Rule` instances loaded from rule file paths."""
    for path in rules_paths:
        if path.name.startswith("_"):
            continue
        rule = Rule.from_path(path)
        if rule and rule.is_enabled:
            yield rule


def get_rules_import_paths() -> Iterator[Path]:
    """Yield directories containing bundled, user, and third-party contrib rules."""
    yield Path(__file__).parent / "rules"
    if getattr(settings, "user_dir", None):
        yield settings.user_dir / "rules"
    for entry in sys.path:
        base = Path(entry)
        if not base.is_dir():
            continue
        for contrib_module in base.glob("oops_contrib_*"):
            contrib_rules = contrib_module / "rules"
            if contrib_rules.is_dir():
                yield contrib_rules


def get_rules() -> list[Rule]:
    """Return all enabled rules sorted ascending by priority."""
    paths = [
        rule_path
        for path in get_rules_import_paths()
        if path.is_dir()
        for rule_path in sorted(path.glob("*.py"))
    ]
    return sorted(get_loaded_rules(paths), key=lambda rule: rule.priority)


def organize_commands(
    corrected_commands: Iterable[CorrectedCommand],
) -> Iterator[CorrectedCommand]:
    """Yield unique corrected commands sorted ascending by priority."""
    iterator = iter(corrected_commands)
    try:
        first_command = next(iterator)
        yield first_command
    except StopIteration:
        return

    without_duplicates = {
        command
        for command in sorted(iterator, key=lambda cmd: cmd.priority)
        if command != first_command
    }
    sorted_commands = sorted(without_duplicates, key=lambda cmd: cmd.priority)
    logs.debug(
        "Corrected commands: "
        + ", ".join(str(cmd) for cmd in [first_command, *sorted_commands])
    )
    yield from sorted_commands


def get_corrected_commands(command: Command) -> Iterator[CorrectedCommand]:
    """Match `command` against enabled rules synchronously and yield deduplicated fixes."""
    corrected_commands = (
        corrected
        for rule in get_rules()
        if rule.is_match(command)
        for corrected in rule.get_corrected_commands(command)
    )
    return organize_commands(corrected_commands)


async def get_corrected_commands_async(
    command: Command,
) -> list[CorrectedCommand]:
    """Evaluate enabled rules concurrently and return deduplicated priority-ordered fixes."""
    rules = sorted(get_rules(), key=lambda r: r.priority)

    async def _eval_rule(rule: Rule) -> list[CorrectedCommand]:
        if not await rule.is_match_async(command):
            return []
        items: list[CorrectedCommand] = []
        async for corrected in rule.get_corrected_commands_async(command):
            items.append(corrected)
        return items

    batches = await asyncio.gather(*(_eval_rule(rule) for rule in rules))
    flat = [item for batch in batches for item in batch]
    return list(organize_commands(flat))


class Corrector:
    """Object-oriented facade for synchronous command correction."""

    def __init__(self, rules: list[Rule] | None = None) -> None:
        self._rules = rules

    def get_rules(self) -> list[Rule]:
        rules = self._rules if self._rules is not None else get_rules()
        return sorted(rules, key=lambda r: r.priority)

    def get_corrected_commands(self, command: Command) -> list[CorrectedCommand]:
        corrected = (
            item
            for rule in self.get_rules()
            if rule.is_match(command)
            for item in rule.get_corrected_commands(command)
        )
        return list(organize_commands(corrected))


class AsyncCorrector:
    """Object-oriented facade for asynchronous command correction."""

    def __init__(self, rules: list[Rule] | None = None) -> None:
        self._rules = rules

    def get_rules(self) -> list[Rule]:
        rules = self._rules if self._rules is not None else get_rules()
        return sorted(rules, key=lambda r: r.priority)

    async def get_corrected_commands(self, command: Command) -> list[CorrectedCommand]:
        rules = self.get_rules()

        async def _eval_rule(rule: Rule) -> list[CorrectedCommand]:
            if not await rule.is_match_async(command):
                return []
            items: list[CorrectedCommand] = []
            async for item in rule.get_corrected_commands_async(command):
                items.append(item)
            return items

        batches = await asyncio.gather(*(_eval_rule(rule) for rule in rules))
        return list(organize_commands(item for batch in batches for item in batch))
