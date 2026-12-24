from __future__ import annotations

from ..types import Command

patterns = [
    "permission denied",
    "eacces",
    "pkg: insufficient privileges",
    "you cannot perform this operation unless you are root",
    "non-root users cannot",
    "operation not permitted",
    "not super-user",
    "superuser privilege",
    "root privilege",
    "this command has to be run under the root user.",
    "this operation requires root.",
    "requested operation requires superuser privilege",
    "must be run as root",
    "must run as root",
    "must be superuser",
    "must be root",
    "need to be root",
    "need root",
    "needs to be run as root",
    "only root can ",
    "you don't have access to the history db.",
    "authentication is required",
    "edspermissionerror",
    "you don't have write permissions",
    "use `sudo`",
    "sudorequirederror",
    "error: insufficient privileges",
    "updatedb: can not open a temporary file",
]


def match(command: Command) -> bool:
    parts = command.script_parts
    if parts and "&&" not in parts and parts[0] == "sudo":
        return False
    output_lower = (command.output or "").lower()
    return any(pattern in output_lower for pattern in patterns)


def get_new_command(command: Command) -> str:
    if "&&" in command.script:
        inner = " ".join(part for part in command.script_parts if part != "sudo")
        return f'sudo sh -c "{inner}"'
    if ">" in command.script:
        escaped = command.script.replace('"', r"\"")
        return f'sudo sh -c "{escaped}"'
    return f"sudo {command.script}"
