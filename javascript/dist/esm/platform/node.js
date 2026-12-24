/** Node.js runtime adapter implementation using built-in node:* modules only. */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { listTarEntries, listZipEntries } from "../archive.js";
export class NodeRuntimeAdapter {
    isBrowser = false;
    platform = process.platform;
    pathSep = path.delimiter;
    getEnv() {
        return process.env;
    }
    cwd() {
        return process.cwd();
    }
    homedir() {
        return os.homedir();
    }
    tmpdir() {
        return os.tmpdir();
    }
    username() {
        try {
            return os.userInfo().username;
        }
        catch {
            return process.env.USER ?? process.env.USERNAME ?? "user";
        }
    }
    pid() {
        return process.pid;
    }
    ppid() {
        return process.ppid;
    }
    joinPath(...segments) {
        return path.join(...segments);
    }
    resolvePath(...segments) {
        return path.resolve(...segments);
    }
    basename(filePath) {
        return path.basename(filePath);
    }
    dirname(filePath) {
        return path.dirname(filePath);
    }
    relativePath(from, to) {
        return path.relative(from, to);
    }
    exists(filePath) {
        return fs.existsSync(filePath);
    }
    isFile(filePath) {
        try {
            return fs.statSync(filePath).isFile();
        }
        catch {
            return false;
        }
    }
    isDir(filePath) {
        try {
            return fs.statSync(filePath).isDirectory();
        }
        catch {
            return false;
        }
    }
    isExecutable(filePath) {
        try {
            if (process.platform === "win32") {
                return fs.statSync(filePath).isFile();
            }
            fs.accessSync(filePath, fs.constants.X_OK);
            return true;
        }
        catch {
            return false;
        }
    }
    readFile(filePath) {
        return fs.readFileSync(filePath, "utf8");
    }
    writeFile(filePath, content) {
        fs.writeFileSync(filePath, content, "utf8");
    }
    appendFile(filePath, content) {
        fs.appendFileSync(filePath, content, "utf8");
    }
    mkdirp(dirPath) {
        fs.mkdirSync(dirPath, { recursive: true });
    }
    readDir(dirPath) {
        try {
            const entries = fs.readdirSync(dirPath, { withFileTypes: true });
            return entries.map((e) => ({ name: e.name, isDir: e.isDirectory() }));
        }
        catch {
            return [];
        }
    }
    removeFile(filePath) {
        fs.unlinkSync(filePath);
    }
    mtimeMs(filePath) {
        try {
            return fs.statSync(filePath).mtimeMs;
        }
        catch {
            return 0;
        }
    }
    fileSize(filePath) {
        try {
            return fs.statSync(filePath).size;
        }
        catch {
            return 0;
        }
    }
    which(program) {
        if (!program)
            return null;
        if (program.includes("/") || program.includes("\\")) {
            return this.isFile(program) && this.isExecutable(program) ? program : null;
        }
        const pathVar = this.getEnv().PATH ?? "";
        const dirs = pathVar.split(path.delimiter).filter(Boolean);
        const exts = process.platform === "win32"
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
                if (this.isFile(rawCandidate))
                    return rawCandidate;
            }
        }
        return null;
    }
    execSync(command, args, opts) {
        try {
            const res = spawnSync(command, args, {
                encoding: "utf8",
                env: opts?.env ?? this.getEnv(),
                timeout: opts?.timeoutMs,
                shell: opts?.shell ?? false,
                windowsHide: true,
            });
            if (res.error && res.error.code === "ETIMEDOUT") {
                return { stdout: "", stderr: "", status: null };
            }
            return {
                stdout: res.stdout ?? "",
                stderr: res.stderr ?? "",
                status: res.status,
            };
        }
        catch {
            return { stdout: "", stderr: "", status: null };
        }
    }
    execAsync(command, args, opts) {
        return new Promise((resolve) => {
            const child = spawn(command, args, {
                env: opts?.env ?? this.getEnv(),
                shell: opts?.shell ?? false,
                windowsHide: true,
            });
            const outChunks = [];
            const errChunks = [];
            let timedOut = false;
            const timer = opts?.timeoutMs && opts.timeoutMs > 0
                ? setTimeout(() => {
                    timedOut = true;
                    try {
                        if (process.platform === "win32" && child.pid) {
                            spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
                                windowsHide: true,
                            });
                        }
                        else {
                            child.kill("SIGKILL");
                        }
                    }
                    catch {
                        // ignore
                    }
                }, opts.timeoutMs)
                : null;
            child.stdout?.on("data", (d) => outChunks.push(d));
            child.stderr?.on("data", (d) => errChunks.push(d));
            child.on("error", () => {
                if (timer)
                    clearTimeout(timer);
                resolve({ stdout: "", stderr: "", status: null });
            });
            child.on("close", (code) => {
                if (timer)
                    clearTimeout(timer);
                if (timedOut) {
                    resolve({ stdout: "", stderr: "", status: null });
                }
                else {
                    resolve({
                        stdout: Buffer.concat(outChunks).toString("utf8"),
                        stderr: Buffer.concat(errChunks).toString("utf8"),
                        status: code,
                    });
                }
            });
        });
    }
    openCommand(target) {
        if (process.platform === "win32") {
            return `cmd /c start ${target}`;
        }
        if (this.which("xdg-open")) {
            return `xdg-open ${target}`;
        }
        return `open ${target}`;
    }
    listTarEntries(filePath) {
        return listTarEntries(filePath);
    }
    listZipEntries(filePath) {
        return listZipEntries(filePath);
    }
    writeStdout(text) {
        process.stdout.write(text);
    }
    writeStderr(text) {
        process.stderr.write(text);
    }
    isPathWithinCwd(entryPath) {
        try {
            const cwdReal = fs.realpathSync(this.cwd());
            const resolved = path.isAbsolute(entryPath)
                ? path.resolve(entryPath)
                : path.resolve(cwdReal, entryPath);
            const targetReal = fs.existsSync(resolved) ? fs.realpathSync(resolved) : resolved;
            const rel = path.relative(cwdReal, targetReal);
            return Boolean(rel) && !rel.startsWith("..") && !path.isAbsolute(rel);
        }
        catch {
            return false;
        }
    }
    async readKey() {
        return new Promise((resolve) => {
            const stdin = process.stdin;
            const wasRaw = stdin.isRaw;
            if (stdin.isTTY && typeof stdin.setRawMode === "function") {
                stdin.setRawMode(true);
            }
            stdin.resume();
            const onData = (buf) => {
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
//# sourceMappingURL=node.js.map