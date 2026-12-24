"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UnsupportedPlatformError = exports.ShellError = exports.OutputReaderError = exports.RuleLoadError = exports.ConfigurationError = exports.ScriptNotInLogError = exports.NoRuleMatchedError = exports.EmptyCommandError = exports.OopsError = void 0;
/** Error hierarchy for oops. */
class OopsError extends Error {
    constructor(message) {
        super(message);
        this.name = new.target.name;
    }
}
exports.OopsError = OopsError;
class EmptyCommandError extends OopsError {
    constructor(message = "Empty command") {
        super(message);
    }
}
exports.EmptyCommandError = EmptyCommandError;
class NoRuleMatchedError extends OopsError {
    constructor(message = "No rule matched the command") {
        super(message);
    }
}
exports.NoRuleMatchedError = NoRuleMatchedError;
class ScriptNotInLogError extends OopsError {
    constructor(message = "Script not found in log") {
        super(message);
    }
}
exports.ScriptNotInLogError = ScriptNotInLogError;
class ConfigurationError extends OopsError {
}
exports.ConfigurationError = ConfigurationError;
class RuleLoadError extends OopsError {
}
exports.RuleLoadError = RuleLoadError;
class OutputReaderError extends OopsError {
}
exports.OutputReaderError = OutputReaderError;
class ShellError extends OopsError {
}
exports.ShellError = ShellError;
class UnsupportedPlatformError extends OopsError {
}
exports.UnsupportedPlatformError = UnsupportedPlatformError;
//# sourceMappingURL=errors.js.map