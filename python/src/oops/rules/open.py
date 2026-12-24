from __future__ import annotations

from ..shells import shell
from ..types import Command
from ..utils import eager, for_app


def is_arg_url(command: Command) -> bool:
    return any(
        token in command.script
        for token in (".com", ".edu", ".info", ".io", ".ly", ".me", ".net", ".org", ".se", "www.")
    )


@for_app("open", "xdg-open", "gnome-open", "kde-open")
def match(command: Command) -> bool:
    output = (command.output or "").strip()
    return is_arg_url(command) or (
        output.startswith("The file ") and output.endswith(" does not exist.")
    )


@eager
def get_new_command(command: Command):
    output = (command.output or "").strip()
    if is_arg_url(command):
        yield command.script.replace("open ", "open http://")
    elif output.startswith("The file ") and output.endswith(" does not exist."):
        arg = command.script.split(" ", 1)[1]
        for option in ("touch", "mkdir"):
            yield shell.and_(f"{option} {arg}", command.script)
