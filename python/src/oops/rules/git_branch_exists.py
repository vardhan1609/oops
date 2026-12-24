from __future__ import annotations

import re

from ..shells import shell
from ..specific.git import git_support
from ..types import Command
from ..utils import eager


@git_support
def match(command: Command) -> bool:
    output = command.output or ""
    return "fatal: A branch named '" in output and "' already exists." in output


@git_support
@eager
def get_new_command(command: Command):
    branch_name = re.findall(
        r"fatal: A branch named '(.+)' already exists.", command.output or ""
    )[0]
    escaped = branch_name.replace("'", r"\'")
    templates = [
        ["git branch -d {0}", "git branch {0}"],
        ["git branch -d {0}", "git checkout -b {0}"],
        ["git branch -D {0}", "git branch {0}"],
        ["git branch -D {0}", "git checkout -b {0}"],
        ["git checkout {0}"],
    ]
    for template in templates:
        yield shell.and_(*template).format(escaped)
