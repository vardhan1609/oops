/** Node.js runtime adapter implementation using built-in node:* modules only. */
import type { ExecResult, RuntimeAdapter } from "./runtime.js";
export declare class NodeRuntimeAdapter implements RuntimeAdapter {
    readonly isBrowser = false;
    readonly platform: string;
    readonly pathSep: string;
    getEnv(): Record<string, string | undefined>;
    cwd(): string;
    homedir(): string;
    tmpdir(): string;
    username(): string;
    pid(): number;
    ppid(): number;
    joinPath(...segments: string[]): string;
    resolvePath(...segments: string[]): string;
    basename(filePath: string): string;
    dirname(filePath: string): string;
    relativePath(from: string, to: string): string;
    exists(filePath: string): boolean;
    isFile(filePath: string): boolean;
    isDir(filePath: string): boolean;
    isExecutable(filePath: string): boolean;
    readFile(filePath: string): string;
    writeFile(filePath: string, content: string): void;
    appendFile(filePath: string, content: string): void;
    mkdirp(dirPath: string): void;
    readDir(dirPath: string): Array<{
        name: string;
        isDir: boolean;
    }>;
    removeFile(filePath: string): void;
    mtimeMs(filePath: string): number;
    fileSize(filePath: string): number;
    which(program: string): string | null;
    execSync(command: string, args: string[], opts?: {
        env?: Record<string, string | undefined>;
        timeoutMs?: number;
        shell?: boolean;
    }): ExecResult;
    execAsync(command: string, args: string[], opts?: {
        env?: Record<string, string | undefined>;
        timeoutMs?: number;
        shell?: boolean;
    }): Promise<ExecResult>;
    openCommand(target: string): string;
    listTarEntries(filePath: string): string[];
    listZipEntries(filePath: string): string[];
    writeStdout(text: string): void;
    writeStderr(text: string): void;
    isPathWithinCwd(entryPath: string): boolean;
    readKey(): Promise<string>;
}
