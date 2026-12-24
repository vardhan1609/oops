"""Colored console logging, diagnostics, and setup messaging for oops."""

from __future__ import annotations

import sys
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import datetime
from traceback import format_exception
from typing import Any

import colorama

from . import const
from .conf import settings


def color(color_code: str) -> str:
    """Return ANSI color escape sequence unless `settings.no_colors` is enabled."""
    if settings.no_colors:
        return ""
    return color_code


def warn(title: str) -> None:
    """Log a warning message to stderr."""
    sys.stderr.write(
        f"{color(colorama.Back.RED + colorama.Fore.WHITE + colorama.Style.BRIGHT)}"
        f"[WARN] {title}{color(colorama.Style.RESET_ALL)}\n"
    )


def exception(title: str, exc_info: tuple[Any, Any, Any]) -> None:
    """Log an exception traceback to stderr."""
    warn_c = color(colorama.Back.RED + colorama.Fore.WHITE + colorama.Style.BRIGHT)
    reset_c = color(colorama.Style.RESET_ALL)
    trace = "".join(format_exception(*exc_info))
    sys.stderr.write(
        f"{warn_c}[WARN] {title}:{reset_c}\n{trace}"
        f"{warn_c}----------------------------{reset_c}\n\n"
    )


def rule_failed(rule: Any, exc_info: tuple[Any, Any, Any]) -> None:
    """Log an unexpected failure inside a rule matcher."""
    exception(f"Rule {rule.name}", exc_info)


def failed(msg: str) -> None:
    """Log a failure or abort message in red to stderr."""
    sys.stderr.write(f"{color(colorama.Fore.RED)}{msg}{color(colorama.Style.RESET_ALL)}\n")


def show_corrected_command(corrected_command: Any) -> None:
    """Display the selected command without confirmation prompt."""
    side_effect = " (+side effect)" if corrected_command.side_effect else ""
    sys.stderr.write(
        f"{const.USER_COMMAND_MARK}{color(colorama.Style.BRIGHT)}"
        f"{corrected_command.script}{color(colorama.Style.RESET_ALL)}{side_effect}\n"
    )


def confirm_text(corrected_command: Any) -> None:
    """Display interactive selection prompt on stderr."""
    side_effect = " (+side effect)" if corrected_command.side_effect else ""
    reset_c = color(colorama.Style.RESET_ALL)
    blue_c = color(colorama.Fore.BLUE)
    sys.stderr.write(
        f"{const.USER_COMMAND_MARK}\033[1K\r{color(colorama.Style.BRIGHT)}"
        f"{corrected_command.script}{reset_c}{side_effect} "
        f"[{color(colorama.Fore.GREEN)}enter{reset_c}/{blue_c}↑{reset_c}/"
        f"{blue_c}↓{reset_c}/{color(colorama.Fore.RED)}ctrl+c{reset_c}]"
    )


def debug(msg: str) -> None:
    """Emit debug message to stderr when `settings.debug` is enabled."""
    if settings.debug:
        sys.stderr.write(
            f"{color(colorama.Fore.BLUE)}{color(colorama.Style.BRIGHT)}DEBUG:"
            f"{color(colorama.Style.RESET_ALL)} {msg}\n"
        )


@contextmanager
def debug_time(msg: str) -> Iterator[None]:
    """Measure elapsed wall time of a block and emit a debug log line."""
    started = datetime.now()
    try:
        yield
    finally:
        debug(f"{msg} took: {datetime.now() - started}")


def how_to_configure_alias(configuration_details: Any, alias_name: str = "oops") -> None:
    """Print shell configuration instructions when the alias is not configured yet."""
    bold = color(colorama.Style.BRIGHT)
    reset = color(colorama.Style.RESET_ALL)
    print(f"Seems like {bold}{alias_name}{reset} alias isn't configured!")

    if configuration_details:
        details = configuration_details._asdict()
        print(
            f"Please put {bold}{details['content']}{reset} in your "
            f"{bold}{details['path']}{reset} and apply "
            f"changes with {bold}{details['reload']}{reset} or restart your shell."
        )
        if configuration_details.can_configure_automatically:
            print(
                f"Or run {bold}{alias_name}{reset} a second time to configure "
                "it automatically."
            )

    print("More details - https://github.com/vardhan1609/oops#manual-installation")


def already_configured(configuration_details: Any, alias_name: str = "oops") -> None:
    """Inform the user that the alias is already present in shell config."""
    bold = color(colorama.Style.BRIGHT)
    reset = color(colorama.Style.RESET_ALL)
    print(
        f"Seems like {bold}{alias_name}{reset} alias is already configured!\n"
        f"For applying changes run {bold}{configuration_details.reload}{reset} "
        "or restart your shell."
    )


def configured_successfully(configuration_details: Any, alias_name: str = "oops") -> None:
    """Confirm automatic alias configuration."""
    bold = color(colorama.Style.BRIGHT)
    reset = color(colorama.Style.RESET_ALL)
    print(
        f"{bold}{alias_name}{reset} alias configured successfully!\n"
        f"For applying changes run {bold}{configuration_details.reload}{reset} "
        "or restart your shell."
    )


def version(app_version: str, python_version: str, shell_info: str) -> None:
    """Write version banner to stderr."""
    sys.stderr.write(f"oops {app_version} using Python {python_version} and {shell_info}\n")
