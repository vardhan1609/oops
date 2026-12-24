from __future__ import annotations

import re
from collections.abc import Iterator
from itertools import dropwhile, islice, takewhile

from ..specific.sudo import sudo_support
from ..types import Command
from ..utils import cache, for_app, replace_command, which
from ._helpers import run_command_lines


@sudo_support
@for_app("docker")
def match(command: Command) -> bool:
    output = command.output or ""
    return "is not a docker command" in output or "Usage:\tdocker" in output


def _parse_commands(lines: list[str], starts_with: str) -> list[str]:
    sliced: Iterator[str] = dropwhile(lambda line: not line.startswith(starts_with), lines)
    sliced = islice(sliced, 1, None)
    block = list(takewhile(lambda line: line.strip(), sliced))
    return [line.strip().split(" ")[0] for line in block]


def get_docker_commands() -> list[str]:
    lines = [f"{line}\n" for line in run_command_lines(["docker"])]
    management_commands = (
        _parse_commands(lines, "Management Commands:")
        if "Management Commands:\n" in lines
        else []
    )
    regular_commands = _parse_commands(lines, "Commands:")
    return management_commands + regular_commands


if which("docker"):
    get_docker_commands = cache(which("docker"))(get_docker_commands)


@sudo_support
def get_new_command(command: Command) -> list[str]:
    output = command.output or ""
    if "Usage:" in output and len(command.script_parts) > 2:
        management_subcommands = _parse_commands(output.split("\n"), "Commands:")
        return replace_command(command, command.script_parts[2], management_subcommands)

    wrong_command = re.findall(r"docker: '(\w+)' is not a docker command.", output)[0]
    return replace_command(command, wrong_command, get_docker_commands())
