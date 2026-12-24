from __future__ import annotations

from ..types import Command
from ..utils import for_app, replace_argument, replace_command

_STATE_SUBCOMMANDS = ("list", "show", "mv", "rm", "pull", "push", "replace-provider")
_STATE_ALIASES = {
    "ls": "list",
    "move": "mv",
    "remove": "rm",
    "del": "rm",
    "shw": "show",
}

_WORKSPACE_SUBCOMMANDS = ("list", "show", "new", "select", "delete")
_WORKSPACE_ALIASES = {
    "ls": "list",
    "create": "new",
    "switch": "select",
    "use": "select",
    "rm": "delete",
    "remove": "delete",
    "del": "delete",
}

_ERR_HINTS = ("unknown command", "invalid subcommand", "usage: terraform", "has no command", "too many command line arguments")


@for_app("terraform", at_least=2)
def match(command: Command) -> bool:
    parts = command.script_parts
    lower = (command.output or "").lower()
    if not any(h in lower for h in _ERR_HINTS):
        return False

    if parts[1] in ("-v", "ver"):
        return True
    if len(parts) >= 3 and parts[1] == "state" and parts[2] not in _STATE_SUBCOMMANDS:
        return True
    if len(parts) >= 3 and parts[1] == "workspace" and parts[2] not in _WORKSPACE_SUBCOMMANDS:
        return True
    return False


def get_new_command(command: Command) -> str | list[str]:
    parts = command.script_parts
    if parts[1] == "-v":
        return replace_argument(command.script, "-v", "-version")
    if parts[1] == "ver":
        return replace_argument(command.script, "ver", "version")

    sub = parts[2] if len(parts) >= 3 else ""
    if parts[1] == "state":
        if sub in _STATE_ALIASES:
            return [replace_argument(command.script, sub, _STATE_ALIASES[sub])]
        return replace_command(command, sub, _STATE_SUBCOMMANDS)
    if parts[1] == "workspace":
        if sub in _WORKSPACE_ALIASES:
            return [replace_argument(command.script, sub, _WORKSPACE_ALIASES[sub])]
        return replace_command(command, sub, _WORKSPACE_SUBCOMMANDS)
    return []
