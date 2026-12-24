"""oops — cross-platform console command corrector."""

from __future__ import annotations

__version__ = "1.0.0"

from .argument_parser import Parser
from .conf import Settings, settings
from .corrector import (
    AsyncCorrector,
    Corrector,
    get_corrected_commands,
    get_corrected_commands_async,
    get_rules,
    organize_commands,
)
from .exceptions import (
    ConfigurationError,
    EmptyCommand,
    EmptyCommandError,
    NoRuleMatched,
    NoRuleMatchedError,
    OopsError,
    OutputReaderError,
    RuleLoadError,
    ScriptNotInLog,
    ScriptNotInLogError,
    ShellError,
    UnsupportedPlatformError,
)
from .types import Command, CorrectedCommand, Rule

__all__ = [
    "__version__",
    "AsyncCorrector",
    "Command",
    "ConfigurationError",
    "CorrectedCommand",
    "Corrector",
    "EmptyCommand",
    "EmptyCommandError",
    "NoRuleMatched",
    "NoRuleMatchedError",
    "OopsError",
    "OutputReaderError",
    "Parser",
    "Rule",
    "RuleLoadError",
    "ScriptNotInLog",
    "ScriptNotInLogError",
    "Settings",
    "ShellError",
    "UnsupportedPlatformError",
    "get_corrected_commands",
    "get_corrected_commands_async",
    "get_rules",
    "organize_commands",
    "settings",
]
