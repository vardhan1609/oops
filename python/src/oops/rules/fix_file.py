from __future__ import annotations

import os
import re

from ..conf import settings
from ..shells import shell
from ..types import Command
from ..utils import default_settings, memoize

_RAW_PATTERNS = (
    r"^    at {file}:{line}:{col}",
    r"^   {file}:{line}:{col}",
    r'^  File "{file}", line {line}',
    r"^awk: {file}:{line}:",
    r"^fatal: bad config file line {line} in {file}",
    r"^llc: {file}:{line}:{col}:",
    r"^lua: {file}:{line}:",
    r"^{file} \(line {line}\):",
    r"^{file}: line {line}: ",
    r"^{file}:{line}:{col}",
    r"^{file}:{line}:",
    r"at {file} line {line}",
)


def _make_pattern(pattern: str) -> re.Pattern[str]:
    compiled = (
        pattern.replace("{file}", r"(?P<file>[^:\n]+)")
        .replace("{line}", r"(?P<line>[0-9]+)")
        .replace("{col}", r"(?P<col>[0-9]+)")
    )
    return re.compile(compiled, re.MULTILINE)


patterns = [_make_pattern(p).search for p in _RAW_PATTERNS]


@memoize
def _search(output: str | None) -> re.Match[str] | None:
    if not output:
        return None
    for pattern in patterns:
        matched = pattern(output)
        if matched and os.path.isfile(matched.group("file")):
            return matched
    return None


def match(command: Command) -> bool:
    if "EDITOR" not in os.environ:
        return False
    return _search(command.output) is not None


@default_settings({"fixlinecmd": "{editor} {file} +{line}", "fixcolcmd": None})
def get_new_command(command: Command) -> str:
    matched = _search(command.output)
    assert matched is not None
    editor = os.environ["EDITOR"]

    if settings.fixcolcmd and "col" in matched.groupdict():
        editor_call = settings.fixcolcmd.format(
            editor=editor,
            file=matched.group("file"),
            line=matched.group("line"),
            col=matched.group("col"),
        )
    else:
        editor_call = settings.fixlinecmd.format(
            editor=editor,
            file=matched.group("file"),
            line=matched.group("line"),
        )
    return shell.and_(editor_call, command.script)
