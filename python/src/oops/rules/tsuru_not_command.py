from __future__ import annotations

import re

from ..types import Command
from ..utils import for_app, get_all_matched_commands, replace_command


@for_app("tsuru")
def match(command: Command) -> bool:
    output = command.output or ""
    return (
        ' is not a tsuru command. See "tsuru help".' in output
        and "\nDid you mean?\n\t" in output
    )


def get_new_command(command: Command) -> list[str]:
    output = command.output or ""
    broken_cmd = re.findall(r'tsuru: "([^"]*)" is not a tsuru command', output)[0]
    return replace_command(command, broken_cmd, get_all_matched_commands(output))
