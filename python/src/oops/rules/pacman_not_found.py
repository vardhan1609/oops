from __future__ import annotations

from ..specific.archlinux import archlinux_env, get_pkgfile
from ..types import Command
from ..utils import replace_command

enabled_by_default, _ = archlinux_env()


def match(command: Command) -> bool:
    parts = command.script_parts
    return (
        bool(parts)
        and (parts[0] in ("pacman", "yay", "pikaur", "yaourt") or parts[0:2] == ["sudo", "pacman"])
        and "error: target not found:" in (command.output or "")
    )


def get_new_command(command: Command) -> list[str]:
    pgr = command.script_parts[-1]
    return replace_command(command, pgr, get_pkgfile(pgr))
