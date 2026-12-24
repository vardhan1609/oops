from __future__ import annotations

from ..shells import shell
from ..types import Command
from ..utils import for_app

_INIT_MARKERS = (
    "this module is not yet installed",
    "initialization required",
    "required plugins are not installed",
    "could not load plugin",
    "backend initialization required",
)
_UPGRADE_MARKERS = (
    "inconsistent dependency lock file",
    "to update the locked dependency",
)


@for_app("terraform")
def match(command: Command) -> bool:
    output = (command.output or "").lower()
    return any(m in output for m in _INIT_MARKERS) or any(m in output for m in _UPGRADE_MARKERS)


def get_new_command(command: Command) -> str:
    output = (command.output or "").lower()
    if any(m in output for m in _UPGRADE_MARKERS):
        return shell.and_("terraform init -upgrade", command.script)
    return shell.and_("terraform init", command.script)
