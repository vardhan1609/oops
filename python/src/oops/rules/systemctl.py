from __future__ import annotations

from ..specific.sudo import sudo_support
from ..types import Command
from ..utils import for_app


@sudo_support
@for_app("systemctl")
def match(command: Command) -> bool:
    cmd = command.script_parts
    return (
        bool(cmd)
        and "Unknown operation '" in (command.output or "")
        and len(cmd) - cmd.index("systemctl") == 3
    )


@sudo_support
def get_new_command(command: Command) -> str:
    cmd = command.script_parts
    cmd[-1], cmd[-2] = cmd[-2], cmd[-1]
    return " ".join(cmd)
