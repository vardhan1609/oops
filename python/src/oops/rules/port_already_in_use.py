from __future__ import annotations

import re

from ..shells import shell
from ..types import Command
from ..utils import memoize, which
from ._helpers import run_command_lines

enabled_by_default = bool(which("lsof"))

patterns = [
    r"bind on address \('.*', (?P<port>\d+)\)",
    r"Unable to bind [^ ]*:(?P<port>\d+)",
    r"can't listen on port (?P<port>\d+)",
    r"listen EADDRINUSE [^ ]*:(?P<port>\d+)",
]


@memoize
def _get_pid_by_port(port: str) -> str | None:
    lines = run_command_lines(["lsof", "-i", f":{port}"])
    if len(lines) > 1 and len(lines[1].split()) > 1:
        return lines[1].split()[1]
    return None


@memoize
def _get_used_port(command: Command) -> str | None:
    output = command.output or ""
    for pattern in patterns:
        matched = re.search(pattern, output)
        if matched:
            return matched.group("port")
    return None


def match(command: Command) -> bool:
    port = _get_used_port(command)
    return bool(port and _get_pid_by_port(port))


def get_new_command(command: Command) -> str:
    port = _get_used_port(command)
    assert port is not None
    pid = _get_pid_by_port(port)
    return shell.and_(f"kill {pid}", command.script)
