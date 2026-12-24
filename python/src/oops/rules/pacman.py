from __future__ import annotations

from ..shells import shell
from ..specific.archlinux import archlinux_env, get_pkgfile
from ..types import Command


def match(command: Command) -> bool:
    return "not found" in (command.output or "") and bool(get_pkgfile(command.script))


def get_new_command(command: Command) -> list[str]:
    packages = get_pkgfile(command.script)
    formatme = shell.and_(f"{pacman} -S {{}}", "{}")
    return [formatme.format(package, command.script) for package in packages]


enabled_by_default, pacman = archlinux_env()
