"""Fix-command entrypoint orchestration."""

from __future__ import annotations

import os
import sys
from difflib import SequenceMatcher
from pprint import pformat
from typing import Any

from .. import const, logs, types
from ..conf import settings
from ..corrector import get_corrected_commands
from ..exceptions import EmptyCommandError
from ..ui import select_command
from ..utils import get_alias, get_all_executables


def _get_raw_command(known_args: Any) -> list[str]:
    if getattr(known_args, "force_command", None):
        return [known_args.force_command]

    raw_history = os.environ.get("OOPS_HISTORY")
    if not raw_history:
        return list(known_args.command or [])

    history = raw_history.split("\n")[::-1]
    alias = get_alias()
    executables = get_all_executables()
    for command in history:
        if not command:
            continue
        diff = SequenceMatcher(a=alias, b=command).ratio()
        if diff < const.DIFF_WITH_ALIAS or command in executables:
            return [command]
    return []


def fix_command(known_args: Any) -> None:
    """Fix the previous command based on CLI args or shell history."""
    settings.init(known_args)
    with logs.debug_time("Total"):
        logs.debug(f"Run with settings: {pformat(settings)}")
        raw_command = _get_raw_command(known_args)

        try:
            command = types.Command.from_raw_script(raw_command)
        except EmptyCommandError:
            logs.debug("Empty command, nothing to do")
            return

        corrected_commands = get_corrected_commands(command)
        selected_command = select_command(corrected_commands)

        if selected_command:
            selected_command.run(command)
        else:
            sys.exit(1)
