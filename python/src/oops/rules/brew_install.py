from __future__ import annotations

import re

from ..specific.brew import brew_available
from ..types import Command
from ..utils import for_app

enabled_by_default = brew_available


def _get_suggestions(text: str) -> list[str]:
    return text.replace(" or ", ", ").split(", ")


@for_app("brew", at_least=2)
def match(command: Command) -> bool:
    output = command.output or ""
    return (
        "install" in command.script
        and "No available formula" in output
        and "Did you mean" in output
    )


def get_new_command(command: Command) -> list[str]:
    matcher = re.search(
        r'Warning: No available formula with the name "(?:[^"]+)". Did you mean (.+)\?',
        command.output or "",
    )
    if not matcher:
        return []
    suggestions = _get_suggestions(matcher.group(1))
    return [f"brew install {formula}" for formula in suggestions]
