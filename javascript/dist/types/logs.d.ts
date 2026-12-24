/** ANSI-colored stderr logging and user setup messages. */
export declare function color(code: string): string;
export declare function warn(title: string): void;
export declare function exception(title: string, err: unknown): void;
export declare function ruleFailed(ruleName: string, err: unknown): void;
export declare function failed(msg: string): void;
export declare function showCorrectedCommand(cmd: {
    script: string;
    sideEffect?: unknown;
}): void;
export declare function confirmText(cmd: {
    script: string;
    sideEffect?: unknown;
}): void;
export declare function debug(msg: string): void;
export declare function debugTime<T>(msg: string, fn: () => T): T;
export declare function howToConfigureAlias(details: {
    content: string;
    path: string;
    reload: string;
    canConfigureAutomatically: boolean;
} | null, aliasName?: string): void;
export declare function alreadyConfigured(details: {
    reload: string;
}, aliasName?: string): void;
export declare function configuredSuccessfully(details: {
    reload: string;
}, aliasName?: string): void;
export declare function version(appVersion: string, nodeVersion: string, shellInfo: string): void;
