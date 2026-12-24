from __future__ import annotations

from urllib.parse import urlparse

from ..types import Command
from ..utils import which


def match(command: Command) -> bool:
    parts = command.script_parts
    if len(parts) != 1:
        return False
    output = command.output or ""
    if which(parts[0]) or not (
        "No such file or directory" in output
        or "not found" in output
        or "is not recognised as" in output
    ):
        return False

    url = urlparse(command.script, scheme="ssh")
    if not url.netloc and url.scheme != "ssh":
        return False
    if url.scheme == "ssh" and not ("@" in command.script and ":" in command.script):
        return False
    return url.scheme in ("http", "https", "ssh")


def get_new_command(command: Command) -> str:
    return f"git clone {command.script}"
