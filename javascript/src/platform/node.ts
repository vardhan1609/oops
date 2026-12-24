/** Node.js runtime adapter implementation using built-in node:* modules only. */

import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { listTarEntries, listZipEntries } from "../archive.js";
import type { ExecResult, RuntimeAdapter } from "./runtime.js";

export class NodeRuntimeAdapter implements RuntimeAdapter {
  readonly isBrowser = false;
  readonly platform: string = process.platform;
  readonly pathSep: string = path.delimiter;

  getEnv(): Record<string, string | undefined> {
    return process.env;
  }
  cwd(): string {
    return process.cwd();
  }
  homedir(): string {
    return os.homedir();
  }
  tmpdir(): string {
    return os.tmpdir();
  }
  username(): string {
    try {
      return os.userInfo().username;
    } catch {
      return process.env.USER ?? process.env.USERNAME ?? "user";
    }
  }
  pid(): number {
    return process.pid;
  }
  ppid(): number {
    return process.ppid;
  }
  joinPath(...segments: string[]): string {
    return path.join(...segments);
  }
  resolvePath(...segments: string[]): string {
    return path.resolve(...segments);
  }
  basename(filePath: string): string {
    return path.basename(filePath);
  }
  dirname(filePath: string): string {
    return path.dirname(filePath);
  }
  relativePath(from: string, to: string): string {
    return path.relative(from, to);
  }
  exists(filePath: string): boolean {
    return fs.existsSync(filePath);
  }
  isFile(filePath: string): boolean {
    try {
      return fs.statSync(filePath).isFile();
    } catch {
      return false;
    }
  }
  isDir(filePath: string): boolean {
    try {
      return fs.statSync(filePath).isDirectory();
    } catch {
      return false;
    }
  }
  isExecutable(filePath: string): boolean {
    try {
      if (process.platform === "win32") {
        return fs.statSync(filePath).isFile();
      }
      fs.accessSync(filePath, fs.constants.X_OK);
      return true;
    } catch {
      return false;
    }
  }
  readFile(filePath: string): string {
    return fs.readFileSync(filePath, "utf8");
  }
  writeFile(filePath: string, content: string): void {
    fs.writeFileSync(filePath, content, "utf8");
  }
  appendFile(filePath: string, content: string): void {
    fs.appendFileSync(filePath, content, "utf8");
  }
  mkdirp(dirPath: string): void {
    fs.mkdirSync(dirPath, { recursive: true });
  }
  readDir(dirPath: string): Array<{ name: string; isDir: boolean }> {
    try {
      const entries = fs.readdirSync(dirPath, { withFileTypes: true });
      return entries.map((e) => ({ name: e.name, isDir: e.isDirectory() }));
    } catch {
      return [];
    }
  }
  removeFile(filePath: string): void {
    fs.unlinkSync(filePath);
  }
  mtimeMs(filePath: string): number {
    try {
      return fs.statSync(filePath).mtimeMs;
    } catch {
      return 0;
    }
  }
  fileSize(filePath: string): number {
    try {
      return fs.statSync(filePath).size;
    } catch {
      return 0;
    }
  }
  which(program: string): string | null {
    if (!program) return null;
    if (program.includes("/") || program.includes("\\")) {
      return this.isFile(program) && this.isExecutable(program) ? program : null;
    }
    const pathVar = this.getEnv().PATH ?? "";
    const dirs = pathVar.split(path.delimiter).filter(Boolean);
    const exts =
      process.platform === "win32"
        ? (this.getEnv().PATHEXT ?? ".COM;.EXE;.BAT;.CMD").split(";").filter(Boolean)
        : [""];

    for (const dir of dirs) {
      const cleanDir = dir.replace(/^"+|"+$/g, "");
      for (const ext of exts) {
        const candidate = path.join(cleanDir, program.endsWith(ext) ? program : `${program}${ext}`);
        if (this.isFile(candidate) && this.isExecutable(candidate)) {
          return candidate;
        }
      }
      if (process.platform === "win32") {
        const rawCandidate = path.join(cleanDir, program);
        if (this.isFile(rawCandidate)) return rawCandidate;
      }
    }
    return null;
  }
  execSync(
    command: string,
    args: string[],
    opts?: { env?: Record<string, string | undefined>; timeoutMs?: number; shell?: boolean },
  ): ExecResult {
    try {
      const res = spawnSync(command, args, {
        encoding: "utf8",
        env: opts?.env ?? this.getEnv(),
        timeout: opts?.timeoutMs,
        shell: opts?.shell ?? false,
        windowsHide: true,
      });
      if (res.error && (res.error as NodeJS.ErrnoException).code === "ETIMEDOUT") {
        return { stdout: "", stderr: "", status: null };
      }
      return {
        stdout: res.stdout ?? "",
        stderr: res.stderr ?? "",
        status: res.status,
      };
    } catch {
      return { stdout: "", stderr: "", status: null };
    }
  }
  execAsync(
    command: string,
    args: string[],
    opts?: { env?: Record<string, string | undefined>; timeoutMs?: number; shell?: boolean },
  ): Promise<ExecResult> {
    return new Promise((resolve) => {
      const child = spawn(command, args, {
        env: opts?.env ?? this.getEnv(),
        shell: opts?.shell ?? false,
        windowsHide: true,
      });
      const outChunks: Buffer[] = [];
      const errChunks: Buffer[] = [];
      let timedOut = false;

      const timer =
        opts?.timeoutMs && opts.timeoutMs > 0
          ? setTimeout(() => {
              timedOut = true;
              try {
                if (process.platform === "win32" && child.pid) {
                  spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
                    windowsHide: true,
                  });
                } else {
                  child.kill("SIGKILL");
                }
              } catch {
                // ignore
              }
            }, opts.timeoutMs)
          : null;

      child.stdout?.on("data", (d: Buffer) => outChunks.push(d));
      child.stderr?.on("data", (d: Buffer) => errChunks.push(d));
      child.on("error", () => {
        if (timer) clearTimeout(timer);
        resolve({ stdout: "", stderr: "", status: null });
      });
      child.on("close", (code) => {
        if (timer) clearTimeout(timer);
        if (timedOut) {
          resolve({ stdout: "", stderr: "", status: null });
        } else {
          resolve({
            stdout: Buffer.concat(outChunks).toString("utf8"),
            stderr: Buffer.concat(errChunks).toString("utf8"),
            status: code,
          });
        }
      });
    });
  }
  openCommand(target: string): string {
    if (process.platform === "win32") {
      return `cmd /c start ${target}`;
    }
    if (this.which("xdg-open")) {
      return `xdg-open ${target}`;
    }
    return `open ${target}`;
  }
  listTarEntries(filePath: string): string[] {
    return listTarEntries(filePath);
  }
  listZipEntries(filePath: string): string[] {
    return listZipEntries(filePath);
  }
  writeStdout(text: string): void {
    process.stdout.write(text);
  }
  writeStderr(text: string): void {
    process.stderr.write(text);
  }
  isPathWithinCwd(entryPath: string): boolean {
    try {
      const cwdReal = fs.realpathSync(this.cwd());
      const resolved = path.isAbsolute(entryPath)
        ? path.resolve(entryPath)
        : path.resolve(cwdReal, entryPath);
      const targetReal = fs.existsSync(resolved) ? fs.realpathSync(resolved) : resolved;
      const rel = path.relative(cwdReal, targetReal);
      return Boolean(rel) && !rel.startsWith("..") && !path.isAbsolute(rel);
    } catch {
      return false;
    }
  }
  async readKey(): Promise<string> {
    return new Promise((resolve) => {
      const stdin = process.stdin;
      const wasRaw = stdin.isRaw;
      if (stdin.isTTY && typeof stdin.setRawMode === "function") {
        stdin.setRawMode(true);
      }
      stdin.resume();
      const onData = (buf: Buffer) => {
        stdin.removeListener("data", onData);
        if (stdin.isTTY && typeof stdin.setRawMode === "function") {
          stdin.setRawMode(Boolean(wasRaw));
        }
        stdin.pause();
        resolve(buf.toString("utf8"));
      };
      stdin.on("data", onData);
    });
  }
}
