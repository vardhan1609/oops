from __future__ import annotations

import os

from ..specific.sudo import sudo_support
from ..types import Command
from ..utils import for_app, get_close_matches
from . import cd_mkdir
from ._helpers import cd_failure_match

MAX_ALLOWED_DIFF = 0.6


def _get_sub_dirs(parent: str) -> list[str]:
    try:
        return [child for child in os.listdir(parent) if os.path.isdir(os.path.join(parent, child))]
    except OSError:
        return []


@sudo_support
@for_app("cd")
def match(command: Command) -> bool:
    return cd_failure_match(command)


@sudo_support
def get_new_command(command: Command) -> str:
    dest = command.script_parts[1].split(os.sep)
    if dest and dest[-1] == "":
        dest = dest[:-1]

    if dest and dest[0] == "":
        cwd = os.sep
        dest = dest[1:]
    else:
        cwd = os.getcwd()

    for directory in dest:
        if directory == ".":
            continue
        if directory == "..":
            cwd = os.path.split(cwd)[0]
            continue
        best_matches = get_close_matches(directory, _get_sub_dirs(cwd), cutoff=MAX_ALLOWED_DIFF)
        if best_matches:
            cwd = os.path.join(cwd, best_matches[0])
        else:
            return cd_mkdir.get_new_command(command)
    return f'cd "{cwd}"'
