from __future__ import annotations

from urllib.parse import urlparse

from ..types import Command
from ..utils import for_app


@for_app("whois", at_least=1)
def match(command: Command) -> bool:
    return True


def get_new_command(command: Command) -> str | list[str]:
    url = command.script_parts[1]
    if "/" in command.script:
        return f"whois {urlparse(url).netloc}"
    if "." in command.script:
        path = urlparse(url).path.split(".")
        return [f"whois {'.'.join(path[n:])}" for n in range(1, len(path))]
    return []
