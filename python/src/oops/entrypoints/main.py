"""Primary CLI entrypoint."""

from __future__ import annotations

from ..system import init_output

init_output()

import os  # noqa: E402
import sys  # noqa: E402
from collections.abc import Sequence  # noqa: E402

from .. import logs  # noqa: E402
from ..argument_parser import Parser  # noqa: E402
from ..shells import shell  # noqa: E402
from ..utils import get_installation_version  # noqa: E402
from .alias import print_alias  # noqa: E402
from .fix_command import fix_command  # noqa: E402


def main(argv: Sequence[str] | None = None) -> None:
    """CLI entrypoint for `oops`."""
    parser = Parser()
    known_args = parser.parse(list(sys.argv if argv is None else argv))

    if known_args.help:
        parser.print_help()
    elif known_args.version:
        logs.version(get_installation_version(), sys.version.split()[0], shell.info())
    elif known_args.alias:
        print_alias(known_args)
    elif known_args.command or "OOPS_HISTORY" in os.environ:
        fix_command(known_args)
    elif known_args.shell_logger:
        try:
            from .shell_logger import shell_logger
        except ImportError:
            logs.warn("Shell logger supports only Linux and macOS")
        else:
            shell_logger(known_args.shell_logger)
    else:
        parser.print_usage()
