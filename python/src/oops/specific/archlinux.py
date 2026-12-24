"""Arch Linux package manager and pkgfile helpers."""

from __future__ import annotations

import subprocess

from .. import utils


@utils.memoize
def get_pkgfile(command: str) -> list[str]:
    """Return packages providing `command` via `pkgfile`."""
    try:
        cleaned = command.strip()
        if cleaned.startswith("sudo "):
            cleaned = cleaned[5:]
        binary = cleaned.split(" ")[0]
        if not binary:
            return []

        packages = subprocess.check_output(
            ["pkgfile", "-b", "-v", binary],
            text=True,
            stderr=utils.DEVNULL,
        ).splitlines()
        return [package.split()[0] for package in packages if package.split()]
    except subprocess.CalledProcessError as err:
        if err.returncode == 1 and not err.output:
            return []
        raise


def archlinux_env() -> tuple[bool, str | None]:
    """Detect active Arch package manager/AUR helper and pkgfile availability."""
    if utils.which("yay"):
        pacman = "yay"
    elif utils.which("pikaur"):
        pacman = "pikaur"
    elif utils.which("yaourt"):
        pacman = "yaourt"
    elif utils.which("pacman"):
        pacman = "sudo pacman"
    else:
        return False, None

    enabled_by_default = bool(utils.which("pkgfile"))
    return enabled_by_default, pacman
