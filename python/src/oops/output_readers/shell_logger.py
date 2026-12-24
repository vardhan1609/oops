"""External Unix-domain socket shell logger reader."""

from __future__ import annotations

import json
import os
import socket
from typing import Any

from .. import const, logs
from .ansi import render_terminal_lines


def _get_socket_path() -> str | None:
    return os.environ.get(const.SHELL_LOGGER_SOCKET_ENV) or os.environ.get(
        const.LEGACY_SHELL_LOGGER_SOCKET_ENV
    )


def is_available() -> bool:
    """Return True when an external shell logger socket exists."""
    path = _get_socket_path()
    if not path:
        return False
    return os.path.exists(path)


def _get_last_n(n: int) -> list[dict[str, Any]]:
    af_unix = getattr(socket, "AF_UNIX", None)
    if af_unix is None:
        return []
    socket_path = _get_socket_path()
    if not socket_path:
        return []
    with socket.socket(af_unix) as client:
        client.connect(socket_path)
        request = json.dumps({"type": "list", "count": n}) + "\n"
        client.sendall(request.encode("utf-8"))
        with client.makefile(encoding="utf-8", errors="replace") as reader:
            response = reader.readline()
            return list(json.loads(response).get("commands", []))


def _get_output_lines(output: str) -> list[str]:
    return render_terminal_lines(output.split("\n"))


def get_output(script: str) -> str | None:
    """Retrieve captured command output from external shell logger."""
    with logs.debug_time("Read output from external shell logger"):
        try:
            commands = _get_last_n(const.SHELL_LOGGER_LIMIT)
        except (OSError, ValueError):
            logs.warn("Can't read from shell logger socket")
            return None
        for command in commands:
            if command.get("command") == script:
                lines = _get_output_lines(command.get("output", ""))
                return "\n".join(lines).strip()
        logs.warn("Output isn't available in shell logger")
        return None
