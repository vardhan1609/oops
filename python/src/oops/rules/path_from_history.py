from __future__ import annotations

import re
from collections import Counter
from pathlib import Path

from ..shells import shell
from ..types import Command
from ..utils import get_valid_history_without_current, memoize, replace_argument

patterns = [
    r"no such file or directory: (.*)$",
    r"cannot access '(.*)': No such file or directory",
    r": (.*): No such file or directory",
    r"can't cd to (.*)$",
]
priority = 800


@memoize
def _get_destination(command: Command) -> str | None:
    output = command.output or ""
    for pattern in patterns:
        found = re.findall(pattern, output)
        if found and found[0] in command.script_parts:
            return str(found[0])
    return None


def match(command: Command) -> bool:
    return bool(_get_destination(command))


def _get_all_absolute_paths_from_history(command: Command):
    counter: Counter[str] = Counter()
    for line in get_valid_history_without_current(command):
        splitted = shell.split_command(line)
        for param in splitted[1:]:
            if param.startswith("/") or param.startswith("~"):
                if param.endswith("/"):
                    param = param[:-1]
                counter[param] += 1
    return (path for path, _ in counter.most_common(None))


def get_new_command(command: Command) -> list[str]:
    destination = _get_destination(command)
    assert destination is not None
    paths = _get_all_absolute_paths_from_history(command)
    return [
        replace_argument(command.script, destination, path)
        for path in paths
        if path.endswith(destination) and Path(path).expanduser().exists()
    ]
