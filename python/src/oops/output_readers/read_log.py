"""Instant-mode mmap output log reader."""

from __future__ import annotations

import mmap
import os
import re
import shlex
import sys
from collections.abc import Iterable

from .. import const, logs
from ..exceptions import ScriptNotInLogError
from .ansi import render_terminal_lines


def _group_by_calls(log_lines: Iterable[str]) -> Iterable[tuple[str, list[str]]]:
    ps1 = os.environ.get("PS1", "")
    ps1_newlines = ps1.count("\\n") + ps1.count("\n")
    ps1_counter = 0

    script_line: str | None = None
    lines: list[str] = []
    for line in log_lines:
        if const.USER_COMMAND_MARK in line or ps1_counter > 0:
            if script_line and ps1_counter == 0:
                yield script_line, lines

            if ps1_newlines > 0:
                if ps1_counter <= 0:
                    ps1_counter = ps1_newlines
                else:
                    ps1_counter -= 1

            script_line = line
            lines = [line]
        elif script_line is not None:
            lines.append(line)

    if script_line:
        yield script_line, lines


def _get_script_group_lines(grouped: list[tuple[str, list[str]]], script: str) -> list[str]:
    try:
        parts = shlex.split(script)
    except ValueError:
        parts = script.split()

    for script_line, lines in reversed(grouped):
        if all(part in script_line for part in parts):
            return lines
    raise ScriptNotInLogError(f"Script {script!r} not found in log")


def _get_output_lines(script: str, log_file: mmap.mmap) -> list[str]:
    data = log_file.read().decode("utf-8", errors="replace")
    data = re.sub(r"\x00+$", "", data)
    lines = data.split("\n")
    grouped = list(_group_by_calls(lines))
    script_lines = _get_script_group_lines(grouped, script)
    return render_terminal_lines(script_lines)


def _skip_old_lines(log_file: mmap.mmap, log_path: str) -> None:
    size = os.path.getsize(log_path)
    if size > const.LOG_SIZE_IN_BYTES:
        log_file.seek(size - const.LOG_SIZE_IN_BYTES)


def get_output(script: str) -> str | None:
    """Read `script` output from instant-mode log file."""
    log_path = os.environ.get("OOPS_OUTPUT_LOG")
    if not log_path:
        logs.warn("Output log isn't specified")
        return None

    if const.USER_COMMAND_MARK not in os.environ.get("PS1", ""):
        logs.warn(
            "PS1 doesn't contain user command mark, please ensure "
            "that PS1 is not changed after oops alias initialization"
        )
        return None

    if sys.platform == "win32":
        logs.warn("Instant mode log reader supports only Linux and macOS")
        return None
    fd: int | None = None
    try:
        with logs.debug_time("Read output from log"):
            fd = os.open(log_path, os.O_RDONLY)
            with mmap.mmap(fd, const.LOG_SIZE_IN_BYTES, mmap.MAP_SHARED, mmap.PROT_READ) as buf:
                _skip_old_lines(buf, log_path)
                lines = _get_output_lines(script, buf)
                output = "\n".join(lines).strip()
                logs.debug(f"Received output: {output}")
                return output
    except OSError:
        logs.warn("Can't read output log")
        return None
    except ScriptNotInLogError:
        logs.warn("Script not found in output log")
        return None
    finally:
        if fd is not None:
            try:
                os.close(fd)
            except OSError:
                pass
