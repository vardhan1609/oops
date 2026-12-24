/** Shared utilities, decorators/wrappers, similarity helpers, and JSON cache. */
export interface MemoizedFn<TArgs extends unknown[], TReturn> {
    (...args: TArgs): TReturn;
    clearCache(): void;
}
export declare const memoizeConfig: {
    disabled: boolean;
};
export declare function memoize<TArgs extends unknown[], TReturn>(fn: (...args: TArgs) => TReturn): MemoizedFn<TArgs, TReturn>;
export declare const which: MemoizedFn<[program: string | null | undefined], string | null>;
export declare function defaultSettings<TCmd>(params: Record<string, unknown>, fn: (command: TCmd) => string | string[] | null): (command: TCmd) => string | string[] | null;
export declare function getClosest(word: string, possibilities: Iterable<string>, cutoff?: number, fallbackToFirst?: boolean): string | null;
export declare function getCloseMatches(word: string, possibilities: Iterable<string>, n?: number, cutoff?: number): string[];
export declare function includePathInSearch(dirPath: string): boolean;
export declare function getAlias(): string;
export declare function escapeRegExp(text: string): string;
export declare function replaceArgument(script: string, fromArg: string, toArg: string): string;
export declare function getAllMatchedCommands(stderr: string, separator?: string | string[]): string[];
export declare function replaceCommand(command: {
    script: string;
}, broken: string, matched: Iterable<string>): string[];
export declare const isApp: MemoizedFn<[command: {
    scriptParts: string[];
}, appNames: string[], atLeast?: number | undefined], boolean>;
export declare function forApp<TCmd extends {
    scriptParts: string[];
}>(appNames: string[], fn: (command: TCmd) => boolean, atLeast?: number): (command: TCmd) => boolean;
export declare function formatRawScript(rawScript: string[]): string;
export declare const cacheConfig: {
    disabled: boolean;
};
export declare class Cache {
    private db;
    private cacheFile;
    private expandHome;
    private initDb;
    private flush;
    getValue<T>(fnKey: string, dependsOn: string[], args: unknown[], compute: () => T): T;
    reset(): void;
}
export declare const _cache: Cache;
export declare function cache<TArgs extends unknown[], TReturn>(dependsOn: string[], fnKey: string, fn: (...args: TArgs) => TReturn): MemoizedFn<TArgs, TReturn>;
