/** Platform runtime adapter abstraction enabling Node.js and pure Browser execution. */
export interface ExecResult {
    stdout: string;
    stderr: string;
    status: number | null;
}
export interface RuntimeAdapter {
    readonly isBrowser: boolean;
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
    readUnixSocket?(socketPath: string, requestJson: string): string | null;
    readKey?(): Promise<string>;
}
export declare class BrowserRuntimeAdapter implements RuntimeAdapter {
    readonly isBrowser = true;
    readonly platform = "browser";
    readonly pathSep = ":";
    private readonly envMap;
    constructor(env?: Record<string, string | undefined>);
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
    exists(): boolean;
    isFile(): boolean;
    isDir(): boolean;
    isExecutable(): boolean;
    readFile(): string;
    writeFile(): void;
    appendFile(): void;
    mkdirp(): void;
    readDir(): Array<{
        name: string;
        isDir: boolean;
    }>;
    removeFile(): void;
    mtimeMs(): number;
    fileSize(): number;
    which(): string | null;
    execSync(): ExecResult;
    execAsync(): Promise<ExecResult>;
    openCommand(target: string): string;
    listTarEntries(): string[];
    listZipEntries(): string[];
    writeStdout(text: string): void;
    writeStderr(text: string): void;
    isPathWithinCwd(entryPath: string): boolean;
}
export declare function setRuntime(adapter: RuntimeAdapter): void;
export declare function getRuntime(): RuntimeAdapter;
