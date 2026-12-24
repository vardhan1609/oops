/** Application and OS-specific helpers for oops rules. */
import { settings } from "../conf.js";
export declare const aptAvailable: () => boolean;
export declare const dnfAvailable: () => boolean;
export declare const nixAvailable: () => boolean;
export declare const yumAvailable: () => boolean;
export declare const npmAvailable: () => boolean;
export declare const brewAvailable: () => boolean;
export declare const chocoAvailable: () => boolean;
export declare function getChocoPackageArg(scriptParts: string[]): string | null;
export declare const getBrewPathPrefix: import("../utils.js").MemoizedFn<[], string | null>;
export declare const getPkgfile: import("../utils.js").MemoizedFn<[command: string], string[]>;
export declare function archlinuxEnv(): [boolean, string | null];
export declare const getNpmScripts: import("../utils.js").MemoizedFn<[], string[]>;
export interface CommandLike {
    script: string;
    output: string | null;
    scriptParts: string[];
    update(patch: {
        script?: string;
        output?: string | null;
    }): CommandLike;
}
export declare function expandGitCommand<T extends CommandLike>(command: T): T;
export declare function gitSupportMatch<T extends CommandLike>(fn: (cmd: T) => boolean | Promise<boolean>): (cmd: T) => boolean | Promise<boolean>;
export declare function gitSupportFix<T extends CommandLike, R>(fn: (cmd: T) => R): (cmd: T) => R | false;
export declare function sudoSupportMatch<T extends CommandLike>(fn: (cmd: T) => boolean | Promise<boolean>): (cmd: T) => boolean | Promise<boolean>;
export declare function sudoSupportFix<T extends CommandLike>(fn: (cmd: T) => string | string[] | null | Promise<string | string[] | null>): (cmd: T) => string | string[] | null | Promise<string | string[] | null>;
export declare function getShellInstance(): import("../shells/generic.js").GenericShell;
export { settings };
