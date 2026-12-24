"""Fish shell adapter."""

from __future__ import annotations

import os
import sys
from subprocess import PIPE, Popen
from time import time

from .. import logs
from ..conf import settings
from ..const import ARGUMENT_PLACEHOLDER
from ..utils import DEVNULL, cache
from .generic import Generic, ShellConfiguration


@cache("~/.config/fish/config.fish", "~/.config/fish/functions")
def _get_functions(overridden: list[str]) -> dict[str, str]:
    proc = Popen(["fish", "-ic", "functions"], stdout=PIPE, stderr=DEVNULL)
    assert proc.stdout is not None
    try:
        output = proc.stdout.read().decode("utf-8", errors="replace").strip()
    finally:
        proc.stdout.close()
        proc.wait()
    functions = output.split("\n") if output else []
    return {func: func for func in functions if func and func not in overridden}


@cache("~/.config/fish/config.fish")
def _get_aliases(overridden: list[str]) -> dict[str, str]:
    aliases: dict[str, str] = {}
    proc = Popen(["fish", "-ic", "alias"], stdout=PIPE, stderr=DEVNULL)
    assert proc.stdout is not None
    try:
        alias_out = proc.stdout.read().decode("utf-8", errors="replace").strip()
    finally:
        proc.stdout.close()
        proc.wait()
    if not alias_out:
        return aliases
    for alias in alias_out.split("\n"):
        name = ""
        value = ""
        matched = False
        for separator in (" ", "="):
            split_alias = alias.replace("alias ", "", 1).split(separator, 1)
            if len(split_alias) == 2:
                name, value = split_alias
                matched = True
                break
        if matched and name not in overridden:
            aliases[name] = value
    return aliases


class Fish(Generic):
    friendly_name = "Fish Shell"

    def _get_overridden_aliases(self) -> list[str]:
        overridden = os.environ.get("OOPS_OVERRIDDEN_ALIASES", "")
        defaults = {"cd", "grep", "ls", "man", "open"}
        for alias in overridden.split(","):
            stripped = alias.strip()
            if stripped:
                defaults.add(stripped)
        return sorted(defaults)

    def app_alias(self, alias_name: str) -> str:
        if settings.alter_history:
            alter_history = (
                "    builtin history delete --exact"
                " --case-sensitive -- $oops_failed_command\n"
                "    builtin history merge\n"
            )
        else:
            alter_history = ""
        return (
            f'function {alias_name} -d "Correct your previous console command"\n'
            "  set -l oops_failed_command $history[1]\n"
            f"  env OOPS_SHELL=fish OOPS_ALIAS={alias_name} PYTHONIOENCODING=utf-8"
            f" oops $oops_failed_command {ARGUMENT_PLACEHOLDER} $argv | read -l oops_fixed_command\n"
            '  if [ "$oops_fixed_command" != "" ]\n'
            "    eval $oops_fixed_command\n"
            f"{alter_history}"
            "  end\n"
            "end"
        )

    def get_aliases(self) -> dict[str, str]:
        overridden = self._get_overridden_aliases()
        functions = dict(_get_functions(overridden))
        raw_aliases = _get_aliases(overridden)
        functions.update(raw_aliases)
        return functions

    def _expand_aliases(self, command_script: str) -> str:
        aliases = self.get_aliases()
        binary = command_script.split(" ")[0]
        if binary in aliases and aliases[binary] != binary:
            return command_script.replace(binary, aliases[binary], 1)
        if binary in aliases:
            escaped = command_script.replace('"', r"\"")
            return f'fish -ic "{escaped}"'
        return command_script

    def _get_history_file_name(self) -> str:
        return os.path.expanduser("~/.config/fish/fish_history")

    def _get_history_line(self, command_script: str) -> str:
        return f"- cmd: {command_script}\n   when: {int(time())}\n"

    def _script_from_history(self, line: str) -> str:
        if "- cmd: " in line:
            return line.split("- cmd: ", 1)[1]
        return ""

    def and_(self, *commands: str) -> str:
        return "; and ".join(commands)

    def or_(self, *commands: str) -> str:
        return "; or ".join(commands)

    def how_to_configure(self) -> ShellConfiguration:
        return self._create_shell_configuration(
            content="oops --alias | source",
            path="~/.config/fish/config.fish",
            reload="fish",
        )

    def _get_version(self) -> str:
        proc = Popen(["fish", "--version"], stdout=PIPE, stderr=DEVNULL)
        assert proc.stdout is not None
        try:
            return proc.stdout.read().decode("utf-8", errors="replace").split()[-1]
        finally:
            proc.stdout.close()
            proc.wait()

    def put_to_history(self, command: str) -> None:
        try:
            self._put_to_history(command)
        except OSError:
            logs.exception("Can't update history", sys.exc_info())

    def _put_to_history(self, command_script: str) -> None:
        history_file_name = self._get_history_file_name()
        if os.path.isfile(history_file_name):
            with open(history_file_name, "a", encoding="utf-8") as history:
                history.write(self._get_history_line(command_script))
