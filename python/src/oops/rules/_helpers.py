"""Shared helpers for bundled oops rules to eliminate duplication and enforce safety."""

from __future__ import annotations

import os
import subprocess
from collections.abc import Iterable, Sequence
from pathlib import Path

from ..shells import shell
from ..types import Command


def run_command_lines(
    args: Sequence[str],
    *,
    use_stderr: bool = False,
    timeout: float = 10.0,
) -> list[str]:
    """Run an external tool safely with timeout and return decoded output lines."""
    try:
        completed = subprocess.run(
            list(args),
            capture_output=True,
            timeout=timeout,
            check=False,
        )
    except (OSError, subprocess.SubprocessError):
        return []

    raw = completed.stderr if use_stderr else completed.stdout
    if not raw and not use_stderr:
        raw = completed.stderr
    return raw.decode("utf-8", errors="replace").splitlines()


def is_path_within_cwd(entry_path: str | Path) -> bool:
    """Return True only when `entry_path` resolves strictly inside the current directory."""
    try:
        cwd = Path.cwd().resolve()
        candidate_raw = Path(entry_path)
        if candidate_raw.is_absolute():
            resolved = candidate_raw.resolve()
        else:
            # Reject symlinks already present on disk that point outside cwd
            if candidate_raw.is_symlink():
                resolved = candidate_raw.resolve()
            else:
                resolved = (cwd / candidate_raw).resolve()
        return resolved.is_relative_to(cwd) and resolved != cwd
    except (OSError, RuntimeError, ValueError):
        return False


def remove_extracted_files(names: Iterable[str]) -> None:
    """Safely remove files extracted into the current directory (ignoring traversal & dirs)."""
    for name in names:
        if not is_path_within_cwd(name):
            continue
        try:
            os.remove(name)
        except OSError:
            pass


def cd_failure_match(command: Command) -> bool:
    """Shared match predicate for failed `cd` directory rules."""
    if not command.script.startswith("cd ") or command.output is None:
        return False
    lower = command.output.lower()
    return any(
        msg in lower
        for msg in (
            "no such file or directory",
            "cd: can't cd to",
            "does not exist",
        )
    )


def git_rm_cached_or_force(command: Command) -> list[str]:
    """Insert `--cached` and `-f` after `rm` in a git rm invocation."""
    parts = command.script_parts
    index = parts.index("rm") + 1
    cached_parts = parts[:]
    cached_parts.insert(index, "--cached")
    force_parts = parts[:]
    force_parts.insert(index, "-f")
    return [" ".join(cached_parts), " ".join(force_parts)]


def shell_and_script(prefix: str, command: Command) -> str:
    """Join a prerequisite command and `command.script` using active shell `and_`."""
    return shell.and_(prefix, command.script)
