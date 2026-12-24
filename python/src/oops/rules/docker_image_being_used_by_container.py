from __future__ import annotations

from ..shells import shell
from ..types import Command
from ..utils import for_app


@for_app("docker")
def match(command: Command) -> bool:
    return "image is being used by running container" in (command.output or "")


def get_new_command(command: Command) -> str:
    container_id = (command.output or "").strip().split(" ")[-1]
    return shell.and_(f"docker container rm -f {container_id}", command.script)
