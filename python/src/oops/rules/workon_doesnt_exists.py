from __future__ import annotations

from pathlib import Path

from ..types import Command
from ..utils import eager, for_app, memoize, replace_command


@memoize
@eager
def _get_all_environments():
    root = Path("~/.virtualenvs").expanduser()
    if not root.is_dir():
        return
    for child in root.iterdir():
        if child.is_dir():
            yield child.name


@for_app("workon")
def match(command: Command) -> bool:
    parts = command.script_parts
    return len(parts) >= 2 and parts[1] not in _get_all_environments()


def get_new_command(command: Command) -> str | list[str]:
    misspelled_env = command.script_parts[1]
    create_new = f"mkvirtualenv {misspelled_env}"
    available = _get_all_environments()
    if available:
        return replace_command(command, misspelled_env, available) + [create_new]
    return create_new
