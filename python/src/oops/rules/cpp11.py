from __future__ import annotations

from ..types import Command
from ..utils import for_app


@for_app("g++", "clang++")
def match(command: Command) -> bool:
    output = command.output or ""
    return (
        "This file requires compiler and library support for the ISO C++ 2011 standard." in output
        or "-Wc++11-extensions" in output
    )


def get_new_command(command: Command) -> str:
    return f"{command.script} -std=c++11"
