from __future__ import annotations

import re

from ..specific.git import git_support
from ..types import Command
from ..utils import replace_argument


@git_support
def match(command: Command) -> bool:
    return "push" in command.script_parts and "git push --set-upstream" in (command.output or "")


def _get_upstream_option_index(command_parts: list[str]) -> int | None:
    if "--set-upstream" in command_parts:
        return command_parts.index("--set-upstream")
    if "-u" in command_parts:
        return command_parts.index("-u")
    return None


@git_support
def get_new_command(command: Command) -> str:
    command_parts = command.script_parts
    upstream_option_index = _get_upstream_option_index(command_parts)

    if upstream_option_index is not None:
        command_parts.pop(upstream_option_index)
        if len(command_parts) > upstream_option_index:
            command_parts.pop(upstream_option_index)
    else:
        push_idx = command_parts.index("push") + 1
        while len(command_parts) > push_idx and command_parts[-1][0] != "-":
            command_parts.pop()

    arguments = re.findall(r"git push (.*)", command.output or "")[-1].replace("'", r"\'").strip()
    return replace_argument(" ".join(command_parts), "push", f"push {arguments}")
