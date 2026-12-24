from __future__ import annotations

from ..types import Command
from ..utils import get_closest, is_app, replace_argument

_ADB_COMMANDS = (
    "backup", "bugreport", "connect", "devices", "disable-verity",
    "disconnect", "enable-verity", "emu", "forward", "get-devpath",
    "get-serialno", "get-state", "install", "install-multiple", "jdwp",
    "keygen", "kill-server", "logcat", "pull", "push", "reboot", "reconnect",
    "restore", "reverse", "root", "run-as", "shell", "sideload",
    "start-server", "sync", "tcpip", "uninstall", "unroot", "usb", "wait-for",
)


def match(command: Command) -> bool:
    return (
        is_app(command, "adb")
        and (command.output or "").startswith("Android Debug Bridge version")
    )


def get_new_command(command: Command) -> str | None:
    parts = command.script_parts
    for idx, arg in enumerate(parts[1:]):
        if arg and arg[0] != "-" and parts[idx] not in ("-s", "-H", "-P", "-L"):
            adb_cmd = get_closest(arg, _ADB_COMMANDS)
            if adb_cmd:
                return replace_argument(command.script, arg, adb_cmd)
    return None
