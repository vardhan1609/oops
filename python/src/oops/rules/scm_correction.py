from __future__ import annotations

from pathlib import Path

from ..types import Command
from ..utils import for_app, memoize

path_to_scm = {".git": "git", ".hg": "hg"}
wrong_scm_patterns = {
    "git": "fatal: Not a git repository",
    "hg": "abort: no repository found",
}


@memoize
def _get_actual_scm() -> str | None:
    for path, scm in path_to_scm.items():
        if Path(path).is_dir():
            return scm
    return None


@for_app(*wrong_scm_patterns.keys())
def match(command: Command) -> bool:
    scm = command.script_parts[0]
    pattern = wrong_scm_patterns[scm]
    return pattern in (command.output or "") and bool(_get_actual_scm())


def get_new_command(command: Command) -> str:
    scm = _get_actual_scm()
    assert scm is not None
    return " ".join([scm] + command.script_parts[1:])
