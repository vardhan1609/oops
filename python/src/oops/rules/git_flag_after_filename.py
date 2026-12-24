from __future__ import annotations

import re

from ..specific.git import git_support
from ..types import Command

error_pattern = r"fatal: bad flag '(.*?)' used after filename"
error_pattern2 = r"fatal: option '(.*?)' must come before non-option arguments"


@git_support
def match(command: Command) -> bool:
    output = command.output or ""
    return bool(re.search(error_pattern, output) or re.search(error_pattern2, output))


@git_support
def get_new_command(command: Command) -> str:
    parts = command.script_parts
    output = command.output or ""
    found = re.search(error_pattern, output) or re.search(error_pattern2, output)
    assert found is not None
    bad_flag = found.group(1)
    bad_flag_index = parts.index(bad_flag)

    filename_index = 0
    for index in reversed(range(bad_flag_index)):
        if parts[index][0] != "-":
            filename_index = index
            break

    parts[bad_flag_index], parts[filename_index] = parts[filename_index], parts[bad_flag_index]
    return " ".join(parts)
