from __future__ import annotations

import re
from pathlib import Path

from ..types import Command
from ..utils import for_app

commands = ("ssh", "scp")


def _is_safe_known_hosts_file(filepath: str) -> bool:
    try:
        candidate = Path(filepath).expanduser().resolve()
        return "known_hosts" in candidate.name and candidate.is_file()
    except OSError:
        return False


@for_app(*commands)
def match(command: Command) -> bool:
    if not command.script or not command.script.startswith(commands):
        return False
    output = command.output or ""
    patterns = (
        r"WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!",
        r"WARNING: POSSIBLE DNS SPOOFING DETECTED!",
        r"Warning: the \S+ host key for '([^']+)' differs from the key for the IP address '([^']+)'",
    )
    return any(re.findall(pattern, output) for pattern in patterns)


def get_new_command(command: Command) -> str:
    return command.script


def side_effect(old_cmd: Command, command: str) -> None:
    offending_pattern = re.compile(
        r"(?:Offending (?:key for IP|\S+ key)|Matching host key) in (.+?):(\d+)",
        re.MULTILINE,
    )
    offending = offending_pattern.findall(old_cmd.output or "")
    for filepath, lineno_str in offending:
        if not _is_safe_known_hosts_file(filepath):
            continue
        lineno = int(lineno_str)
        target = Path(filepath).expanduser().resolve()
        with target.open("r", encoding="utf-8") as fh:
            lines = fh.readlines()
        if 1 <= lineno <= len(lines):
            del lines[lineno - 1]
            with target.open("w", encoding="utf-8") as fh:
                fh.writelines(lines)
