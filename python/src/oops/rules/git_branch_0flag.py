from __future__ import annotations

from ..shells import shell
from ..specific.git import git_support
from ..types import Command
from ..utils import memoize


@memoize
def first_0flag(script_parts: list[str]) -> str | None:
    return next((p for p in script_parts if len(p) == 2 and p.startswith("0")), None)


@git_support
def match(command: Command) -> bool:
    parts = command.script_parts
    return len(parts) > 1 and parts[1] == "branch" and first_0flag(parts) is not None


@git_support
def get_new_command(command: Command) -> str:
    branch_name = first_0flag(command.script_parts)
    assert branch_name is not None
    fixed_flag = branch_name.replace("0", "-")
    fixed_script = command.script.replace(branch_name, fixed_flag)
    output = command.output or ""
    if "A branch named '" in output and "' already exists." in output:
        return shell.and_(f"git branch -D {branch_name}", fixed_script)
    return fixed_script
