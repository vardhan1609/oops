/** Platform runtime adapter abstraction enabling Node.js and pure Browser execution. */

import { UnsupportedPlatformError } from "../errors.js";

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
  readDir(dirPath: string): Array<{ name: string; isDir: boolean }>;
  removeFile(filePath: string): void;
  mtimeMs(filePath: string): number;
  fileSize(filePath: string): number;
  which(program: string): string | null;
  execSync(command: string, args: string[], opts?: { env?: Record<string, string | undefined>; timeoutMs?: number; shell?: boolean }): ExecResult;
  execAsync(command: string, args: string[], opts?: { env?: Record<string, string | undefined>; timeoutMs?: number; shell?: boolean }): Promise<ExecResult>;
  openCommand(target: string): string;
  listTarEntries(filePath: string): string[];
  listZipEntries(filePath: string): string[];
  writeStdout(text: string): void;
  writeStderr(text: string): void;
  isPathWithinCwd(entryPath: string): boolean;
  readUnixSocket?(socketPath: string, requestJson: string): string | null;
  readKey?(): Promise<string>;
}

export class BrowserRuntimeAdapter implements RuntimeAdapter {
  readonly isBrowser = true;
  readonly platform = "browser";
  readonly pathSep = ":";
  private readonly envMap: Record<string, string | undefined>;

  constructor(env: Record<string, string | undefined> = {}) {
    this.envMap = { ...env };
  }

  getEnv(): Record<string, string | undefined> {
    return this.envMap;
  }
  cwd(): string {
    return "/";
  }
  homedir(): string {
    return "/home/user";
  }
  tmpdir(): string {
    return "/tmp";
  }
  username(): string {
    return "browser";
  }
  pid(): number {
    return 1;
  }
  ppid(): number {
    return 0;
  }
  joinPath(...segments: string[]): string {
    return segments.join("/").replace(/\/+/g, "/");
  }
  resolvePath(...segments: string[]): string {
    const joined = this.joinPath(...segments);
    const parts: string[] = [];
    for (const seg of joined.split("/")) {
      if (!seg || seg === ".") continue;
      if (seg === "..") parts.pop();
      else parts.push(seg);
    }
    return "/" + parts.join("/");
  }
  basename(filePath: string): string {
    const clean = filePath.replace(/\\/g, "/");
    const idx = clean.lastIndexOf("/");
    return idx >= 0 ? clean.slice(idx + 1) : clean;
  }
  dirname(filePath: string): string {
    const clean = filePath.replace(/\\/g, "/");
    const idx = clean.lastIndexOf("/");
    return idx > 0 ? clean.slice(0, idx) : idx === 0 ? "/" : ".";
  }
  relativePath(from: string, to: string): string {
    const f = this.resolvePath(from);
    const t = this.resolvePath(to);
    if (t.startsWith(f === "/" ? "/" : f + "/")) {
      return t.slice(f === "/" ? 1 : f.length + 1);
    }
    return "../" + t;
  }
  exists(): boolean {
    return false;
  }
  isFile(): boolean {
    return false;
  }
  isDir(): boolean {
    return false;
  }
  isExecutable(): boolean {
    return false;
  }
  readFile(): string {
    throw new UnsupportedPlatformError("Filesystem reads are not supported in browser runtime");
  }
  writeFile(): void {
    throw new UnsupportedPlatformError("Filesystem writes are not supported in browser runtime");
  }
  appendFile(): void {
    throw new UnsupportedPlatformError("Filesystem writes are not supported in browser runtime");
  }
  mkdirp(): void {}
  readDir(): Array<{ name: string; isDir: boolean }> {
    return [];
  }
  removeFile(): void {
    throw new UnsupportedPlatformError("Filesystem mutations are not supported in browser runtime");
  }
  mtimeMs(): number {
    return 0;
  }
  fileSize(): number {
    return 0;
  }
  which(): string | null {
    return null;
  }
  execSync(): ExecResult {
    throw new UnsupportedPlatformError("Subprocess execution is not supported in browser runtime");
  }
  async execAsync(): Promise<ExecResult> {
    throw new UnsupportedPlatformError("Subprocess execution is not supported in browser runtime");
  }
  openCommand(target: string): string {
    return `open ${target}`;
  }
  listTarEntries(): string[] {
    return [];
  }
  listZipEntries(): string[] {
    return [];
  }
  writeStdout(text: string): void {
    console.log(text);
  }
  writeStderr(text: string): void {
    console.error(text);
  }
  isPathWithinCwd(entryPath: string): boolean {
    const cwd = this.resolvePath(this.cwd());
    const candidate = this.resolvePath(cwd, entryPath);
    const rel = this.relativePath(cwd, candidate);
    return Boolean(rel) && !rel.startsWith("..") && !rel.startsWith("/");
  }
}

let activeRuntime: RuntimeAdapter = new BrowserRuntimeAdapter();

export function setRuntime(adapter: RuntimeAdapter): void {
  activeRuntime = adapter;
}

export function getRuntime(): RuntimeAdapter {
  return activeRuntime;
}
