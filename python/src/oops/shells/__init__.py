"""Shell detection and adapter registry."""

from __future__ import annotations

import os

from psutil import AccessDenied, NoSuchProcess, Process

from .bash import Bash
from .fish import Fish
from .generic import Generic
from .powershell import Powershell
from .tcsh import Tcsh
from .zsh import Zsh

shells: dict[str, type[Generic]] = {
    "bash": Bash,
    "fish": Fish,
    "zsh": Zsh,
    "csh": Tcsh,
    "tcsh": Tcsh,
    "powershell": Powershell,
    "pwsh": Powershell,
}


def _get_shell_from_env() -> Generic | None:
    name = os.environ.get("OOPS_SHELL")
    if name in shells:
        return shells[name]()
    return None


def _get_shell_from_proc() -> Generic:
    try:
        proc: Process | None = Process(os.getpid())
    except (NoSuchProcess, AccessDenied):
        return Generic()

    while proc is not None and proc.pid > 0:
        try:
            proc_name = proc.name()
        except (NoSuchProcess, AccessDenied):
            break
        stem = os.path.splitext(proc_name)[0].lower()
        if stem in shells:
            return shells[stem]()
        try:
            proc = proc.parent()
        except (NoSuchProcess, AccessDenied):
            break

    return Generic()


shell: Generic = _get_shell_from_env() or _get_shell_from_proc()

__all__ = ["Bash", "Fish", "Generic", "Powershell", "Tcsh", "Zsh", "shell", "shells"]
