"""Two-step interactive shell alias auto-configuration helper."""

from __future__ import annotations

from ..system import init_output

init_output()

import getpass  # noqa: E402
import json  # noqa: E402
import os  # noqa: E402
import time  # noqa: E402
from pathlib import Path  # noqa: E402
from tempfile import gettempdir  # noqa: E402
from typing import Any  # noqa: E402

from psutil import Process  # noqa: E402

from .. import const, logs  # noqa: E402
from ..conf import settings  # noqa: E402
from ..shells import shell  # noqa: E402
from ..utils import get_alias  # noqa: E402


def _get_shell_pid() -> int:
    proc = Process(os.getpid())
    parent = proc.parent()
    return parent.pid if parent else os.getpid()


def _get_not_configured_usage_tracker_path() -> Path:
    return Path(gettempdir()) / f"oops.last_not_configured_run_{getpass.getuser()}"


def _record_first_run() -> None:
    info = {"pid": _get_shell_pid(), "time": time.time()}
    with _get_not_configured_usage_tracker_path().open("w", encoding="utf-8") as tracker:
        json.dump(info, tracker)


def _get_previous_command() -> str | None:
    history = shell.get_history()
    return history[-1] if history else None


def _is_second_run() -> bool:
    tracker_path = _get_not_configured_usage_tracker_path()
    if not tracker_path.exists():
        return False

    current_pid = _get_shell_pid()
    with tracker_path.open("r", encoding="utf-8") as tracker:
        try:
            info = json.load(tracker)
        except ValueError:
            return False

    if not (isinstance(info, dict) and info.get("pid") == current_pid):
        return False

    alias = get_alias()
    return (
        _get_previous_command() in (alias, "oops")
        or time.time() - float(info.get("time", 0)) < const.CONFIGURATION_TIMEOUT
    )


def _is_already_configured(configuration_details: Any) -> bool:
    path = Path(configuration_details.path).expanduser()
    if not path.is_file():
        return False
    with path.open("r", encoding="utf-8", errors="ignore") as shell_config:
        return configuration_details.content in shell_config.read()


def _configure(configuration_details: Any) -> None:
    path = Path(configuration_details.path).expanduser()
    with path.open("a", encoding="utf-8") as shell_config:
        shell_config.write(f"\n{configuration_details.content}\n")


def main() -> None:
    """Show alias setup guide on first run and auto-configure on second run."""
    settings.init()
    alias_name = get_alias()
    configuration_details = shell.how_to_configure()
    if configuration_details and configuration_details.can_configure_automatically:
        if _is_already_configured(configuration_details):
            logs.already_configured(configuration_details, alias_name=alias_name)
            return
        if _is_second_run():
            _configure(configuration_details)
            logs.configured_successfully(configuration_details, alias_name=alias_name)
            return
        _record_first_run()

    logs.how_to_configure_alias(configuration_details, alias_name=alias_name)
