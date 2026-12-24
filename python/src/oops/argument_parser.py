"""Command-line argument parser handling placeholder separation."""

from __future__ import annotations

import sys
from argparse import SUPPRESS, ArgumentParser, Namespace
from collections.abc import Sequence

from .const import ARGUMENT_PLACEHOLDER
from .utils import get_alias


class Parser:
    """Argument parser separating oops flags from the failed command's arguments."""

    def __init__(self) -> None:
        self._parser = ArgumentParser(prog="oops", add_help=False)
        self._add_arguments()

    def _add_arguments(self) -> None:
        self._parser.add_argument(
            "-v",
            "--version",
            action="store_true",
            help="show program's version number and exit",
        )
        self._parser.add_argument(
            "-a",
            "--alias",
            nargs="?",
            const=get_alias(),
            help="[custom-alias-name] prints alias for current shell (default: oops)",
        )
        self._parser.add_argument(
            "-l",
            "--shell-logger",
            action="store",
            help="log shell output to the file",
        )
        self._parser.add_argument(
            "--enable-experimental-instant-mode",
            action="store_true",
            help="enable experimental instant mode, use at your own risk",
        )
        self._parser.add_argument(
            "-h",
            "--help",
            action="store_true",
            help="show this help message and exit",
        )
        self._add_conflicting_arguments()
        self._parser.add_argument(
            "-d",
            "--debug",
            action="store_true",
            help="enable debug output",
        )
        self._parser.add_argument(
            "--force-command",
            action="store",
            help=SUPPRESS,
        )
        self._parser.add_argument(
            "command",
            nargs="*",
            help="command that should be fixed",
        )

    def _add_conflicting_arguments(self) -> None:
        group = self._parser.add_mutually_exclusive_group()
        group.add_argument(
            "-y",
            "--yes",
            "--yeah",
            "--hard",
            action="store_true",
            help="execute fixed command without confirmation",
        )
        group.add_argument(
            "-r",
            "--repeat",
            action="store_true",
            help="repeat on failure",
        )

    def _prepare_arguments(self, argv: Sequence[str]) -> list[str]:
        args = list(argv)
        if ARGUMENT_PLACEHOLDER in args:
            index = args.index(ARGUMENT_PLACEHOLDER)
            return args[index + 1 :] + ["--"] + args[:index]
        if args and not args[0].startswith("-") and args[0] != "--":
            return ["--"] + args
        return args

    def parse(self, argv: Sequence[str]) -> Namespace:
        """Parse CLI arguments list (including argv[0])."""
        arguments = self._prepare_arguments(argv[1:])
        return self._parser.parse_args(arguments)

    def print_usage(self) -> None:
        """Print short CLI usage to stderr."""
        self._parser.print_usage(sys.stderr)

    def print_help(self) -> None:
        """Print full CLI help to stderr."""
        self._parser.print_help(sys.stderr)
