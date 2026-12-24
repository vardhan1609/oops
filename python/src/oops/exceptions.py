"""Exception hierarchy for oops."""


class OopsError(Exception):
    """Base exception for all oops errors."""


class EmptyCommandError(OopsError):
    """Raised when an empty command is passed."""


EmptyCommand = EmptyCommandError


class NoRuleMatchedError(OopsError):
    """Raised when no rule matches the failed command."""


NoRuleMatched = NoRuleMatchedError


class ScriptNotInLogError(OopsError):
    """Raised when a command script cannot be located in an output log."""


ScriptNotInLog = ScriptNotInLogError


class ConfigurationError(OopsError):
    """Raised when configuration cannot be loaded or validated."""


class RuleLoadError(OopsError):
    """Raised when a rule module fails to load."""


class OutputReaderError(OopsError):
    """Raised when command output capture fails."""


class ShellError(OopsError):
    """Raised on shell integration or command splitting failures."""


class UnsupportedPlatformError(OopsError):
    """Raised when a feature is unsupported on the current platform."""
