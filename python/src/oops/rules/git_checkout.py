from __future__ import annotations

import re

from ..shells import shell
from ..specific.git import git_support
from ..types import Command
from ..utils import get_closest, replace_argument
from ._helpers import run_command_lines


@git_support
def match(command: Command) -> bool:
    output = command.output or ""
    return (
        "did not match any file(s) known to git" in output
        and "Did you forget to 'git add'?" not in output
    )


def get_branches():
    for line in run_command_lines(["git", "branch", "-a", "--no-color", "--no-column"]):
        if "->" in line:
            continue
        if line.startswith("*"):
            line = line.split(" ")[1]
        if line.strip().startswith("remotes/"):
            line = "/".join(line.split("/")[2:])
        stripped = line.strip()
        if stripped:
            yield stripped


@git_support
def get_new_command(command: Command) -> list[str]:
    missing_file = re.findall(
        r"error: pathspec '([^']*)' did not match any file\(s\) known to git",
        command.output or "",
    )[0]
    closest_branch = get_closest(missing_file, get_branches(), fallback_to_first=False)

    new_commands: list[str] = []
    if closest_branch:
        new_commands.append(replace_argument(command.script, missing_file, closest_branch))
    if len(command.script_parts) > 1 and command.script_parts[1] == "checkout":
        new_commands.append(replace_argument(command.script, "checkout", "checkout -b"))
    if not new_commands:
        new_commands.append(shell.and_(f"git branch {missing_file}", command.script))
    return new_commands
