/** Error hierarchy for oops. */
export declare class OopsError extends Error {
    constructor(message: string);
}
export declare class EmptyCommandError extends OopsError {
    constructor(message?: string);
}
export declare class NoRuleMatchedError extends OopsError {
    constructor(message?: string);
}
export declare class ScriptNotInLogError extends OopsError {
    constructor(message?: string);
}
export declare class ConfigurationError extends OopsError {
}
export declare class RuleLoadError extends OopsError {
}
export declare class OutputReaderError extends OopsError {
}
export declare class ShellError extends OopsError {
}
export declare class UnsupportedPlatformError extends OopsError {
}
