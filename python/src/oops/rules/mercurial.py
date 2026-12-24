from __future__ import annotations

import re

from ..types import Command
from ..utils import for_app, get_closest


def extract_possibilities(command: Command) -> list[str]:
    output = command.output or ""
    possib = re.findall(r"\n\(did you mean one of ([^\?]+)\?\)", output)
    if possib:
        return str(possib[0]).split(", ")
    possib = re.findall(r"\n    ([^$]+)$", output)
    if possib:
        return str(possib[0]).split(" ")
    return []


@for_app("hg")
def match(command: Command) -> bool:
    output = command.output or ""
    return ("hg: unknown command" in output and "(did you mean one of " in output) or (
        "hg: command '" in output and "' is ambiguous:" in output
    )


def get_new_command(command: Command) -> str:
    parts = command.script_parts
    possibilities = extract_possibilities(command)
    parts[1] = get_closest(parts[1], possibilities) or parts[1]
    return " ".join(parts)
