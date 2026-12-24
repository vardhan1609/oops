"""Re-run command output reader with process-tree timeout enforcement (sync & async)."""

from __future__ import annotations

import asyncio
import os
import shlex
from subprocess import PIPE, STDOUT, Popen

from psutil import AccessDenied, NoSuchProcess, Process, TimeoutExpired

from .. import logs
from ..conf import settings


def _kill_process(proc: Process) -> None:
    try:
        proc.kill()
    except (AccessDenied, NoSuchProcess):
        logs.debug(f"Rerun: process PID {proc.pid} could not be terminated")


def _terminate_tree(pid: int) -> None:
    try:
        proc = Process(pid)
    except NoSuchProcess:
        return
    try:
        children = proc.children(recursive=True)
    except (AccessDenied, NoSuchProcess):
        children = []
    for child in children:
        _kill_process(child)
    _kill_process(proc)


def _wait_output(popen: Popen[bytes], is_slow: bool) -> bool:
    proc = Process(popen.pid)
    timeout = settings.wait_slow_command if is_slow else settings.wait_command
    try:
        proc.wait(timeout)
        return True
    except TimeoutExpired:
        for child in proc.children(recursive=True):
            _kill_process(child)
        _kill_process(proc)
        return False


def _is_slow_command(expanded: str) -> bool:
    try:
        parts = shlex.split(expanded)
    except ValueError:
        parts = expanded.split()
    return bool(parts and parts[0] in (settings.slow_commands or []))


def get_output(script: str, expanded: str) -> str | None:
    """Re-run `expanded` synchronously and return combined stdout/stderr, or None on timeout."""
    env = dict(os.environ)
    env.update(settings.env or {})
    is_slow = _is_slow_command(expanded)

    with logs.debug_time(f"Call: {script}; with env: {env}; is slow: {is_slow}"):
        result = Popen(expanded, shell=True, stdin=PIPE, stdout=PIPE, stderr=STDOUT, env=env)
        try:
            if _wait_output(result, is_slow):
                assert result.stdout is not None
                output = result.stdout.read().decode("utf-8", errors="replace")
                logs.debug(f"Received output: {output}")
                return output
            logs.debug("Execution timed out!")
            return None
        finally:
            if result.stdin:
                result.stdin.close()
            if result.stdout:
                result.stdout.close()


async def get_output_async(script: str, expanded: str) -> str | None:
    """Async re-run output reader using `asyncio.create_subprocess_shell`."""
    env = dict(os.environ)
    env.update(settings.env or {})
    is_slow = _is_slow_command(expanded)
    timeout = float(settings.wait_slow_command if is_slow else settings.wait_command)

    with logs.debug_time(f"Async call: {script}; is slow: {is_slow}"):
        proc = await asyncio.create_subprocess_shell(
            expanded,
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.STDOUT,
            env=env,
        )
        try:
            stdout_bytes, _ = await asyncio.wait_for(proc.communicate(), timeout=timeout)
            output = stdout_bytes.decode("utf-8", errors="replace")
            logs.debug(f"Received output: {output}")
            return output
        except asyncio.TimeoutError:
            _terminate_tree(proc.pid)
            try:
                await proc.wait()
            except Exception:
                pass
            logs.debug("Execution timed out!")
            return None
