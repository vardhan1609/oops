from __future__ import annotations

from types import ModuleType

from ..shells import shell
from ..specific.apt import apt_available
from ..types import Command
from ..utils import memoize, which

try:
    from CommandNotFound import CommandNotFound  # type: ignore[import-not-found]

    enabled_by_default = apt_available
    if isinstance(CommandNotFound, ModuleType):
        _get_packages = CommandNotFound.CommandNotFound().get_packages
    else:
        _get_packages = CommandNotFound().getPackages
except ImportError:
    enabled_by_default = False
    _get_packages = None  # type: ignore[assignment]


def _get_executable(command: Command) -> str:
    parts = command.script_parts
    if parts and parts[0] == "sudo" and len(parts) > 1:
        return parts[1]
    return parts[0] if parts else ""


@memoize
def get_package(executable: str) -> str | None:
    if _get_packages is None or not executable:
        return None
    try:
        packages = _get_packages(executable)
        return str(packages[0][0])
    except IndexError:
        return None


def match(command: Command) -> bool:
    output = command.output or ""
    if "not found" in output or "not installed" in output:
        executable = _get_executable(command)
        return bool(executable and not which(executable) and get_package(executable))
    return False


def get_new_command(command: Command) -> str:
    executable = _get_executable(command)
    name = get_package(executable)
    return shell.and_(f"sudo apt-get install {name}", command.script)
