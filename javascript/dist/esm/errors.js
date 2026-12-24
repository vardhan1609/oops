/** Error hierarchy for oops. */
export class OopsError extends Error {
    constructor(message) {
        super(message);
        this.name = new.target.name;
    }
}
export class EmptyCommandError extends OopsError {
    constructor(message = "Empty command") {
        super(message);
    }
}
export class NoRuleMatchedError extends OopsError {
    constructor(message = "No rule matched the command") {
        super(message);
    }
}
export class ScriptNotInLogError extends OopsError {
    constructor(message = "Script not found in log") {
        super(message);
    }
}
export class ConfigurationError extends OopsError {
}
export class RuleLoadError extends OopsError {
}
export class OutputReaderError extends OopsError {
}
export class ShellError extends OopsError {
}
export class UnsupportedPlatformError extends OopsError {
}
//# sourceMappingURL=errors.js.map