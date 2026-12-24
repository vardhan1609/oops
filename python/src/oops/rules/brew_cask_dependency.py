from __future__ import annotations

from ..shells import shell
from ..specific.brew import brew_available
from ..types import Command
from ..utils import eager, for_app

enabled_by_default = brew_available


@for_app("brew")
def match(command: Command) -> bool:
    return "install" in command.script_parts and "brew cask install" in (command.output or "")


@eager
def _get_cask_install_lines(output: str):
    for line in output.split("\n"):
        stripped = line.strip()
        if stripped.startswith("brew cask install"):
            yield stripped


def _get_script_for_brew_cask(output: str) -> str:
    cask_install_lines = _get_cask_install_lines(output)
    if len(cask_install_lines) > 1:
        return shell.and_(*cask_install_lines)
    return str(cask_install_lines[0])


def get_new_command(command: Command) -> str:
    brew_cask_script = _get_script_for_brew_cask(command.output or "")
    return shell.and_(brew_cask_script, command.script)
