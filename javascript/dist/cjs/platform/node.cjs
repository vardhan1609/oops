"use strict";
/** Node.js runtime adapter implementation using built-in node:* modules only. */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NodeRuntimeAdapter = void 0;
const node_child_process_1 = require("node:child_process");
const node_fs_1 = __importDefault(require("node:fs"));
const node_os_1 = __importDefault(require("node:os"));
const node_path_1 = __importDefault(require("node:path"));
const archive_js_1 = require("../archive.cjs");
class NodeRuntimeAdapter {
    isBrowser = false;
    platform = process.platform;
    pathSep = node_path_1.default.delimiter;
    getEnv() {
        return process.env;
    }
    cwd() {
        return process.cwd();
    }
    homedir() {
        return node_os_1.default.homedir();
    }
    tmpdir() {
        return node_os_1.default.tmpdir();
    }
    username() {
        try {
            return node_os_1.default.userInfo().username;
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
        return node_path_1.default.join(...segments);
    }
    resolvePath(...segments) {
        return node_path_1.default.resolve(...segments);
    }
    basename(filePath) {
        return node_path_1.default.basename(filePath);
    }
    dirname(filePath) {
        return node_path_1.default.dirname(filePath);
    }
    relativePath(from, to) {
        return node_path_1.default.relative(from, to);
    }
    exists(filePath) {
        return node_fs_1.default.existsSync(filePath);
    }
    isFile(filePath) {
        try {
            return node_fs_1.default.statSync(filePath).isFile();
        }
        catch {
            return false;
        }
    }
    isDir(filePath) {
        try {
            return node_fs_1.default.statSync(filePath).isDirectory();
        }
        catch {
            return false;
        }
    }
    isExecutable(filePath) {
        try {
            if (process.platform === "win32") {
                return node_fs_1.default.statSync(filePath).isFile();
            }
            node_fs_1.default.accessSync(filePath, node_fs_1.default.constants.X_OK);
            return true;
        }
        catch {
            return false;
        }
    }
    readFile(filePath) {
        return node_fs_1.default.readFileSync(filePath, "utf8");
    }
    writeFile(filePath, content) {
        node_fs_1.default.writeFileSync(filePath, content, "utf8");
    }
    appendFile(filePath, content) {
        node_fs_1.default.appendFileSync(filePath, content, "utf8");
    }
    mkdirp(dirPath) {
        node_fs_1.default.mkdirSync(dirPath, { recursive: true });
    }
    readDir(dirPath) {
        try {
            const entries = node_fs_1.default.readdirSync(dirPath, { withFileTypes: true });
            return entries.map((e) => ({ name: e.name, isDir: e.isDirectory() }));
        }
        catch {
            return [];
        }
    }
    removeFile(filePath) {
        node_fs_1.default.unlinkSync(filePath);
    }
    mtimeMs(filePath) {
        try {
            return node_fs_1.default.statSync(filePath).mtimeMs;
        }
        catch {
            return 0;
        }
    }
    fileSize(filePath) {
        try {
            return node_fs_1.default.statSync(filePath).size;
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
        const dirs = pathVar.split(node_path_1.default.delimiter).filter(Boolean);
        const exts = process.platform === "win32"
            ? (this.getEnv().PATHEXT ?? ".COM;.EXE;.BAT;.CMD").split(";").filter(Boolean)
            : [""];
        for (const dir of dirs) {
            const cleanDir = dir.replace(/^"+|"+$/g, "");
            for (const ext of exts) {
                const candidate = node_path_1.default.join(cleanDir, program.endsWith(ext) ? program : `${program}${ext}`);
                if (this.isFile(candidate) && this.isExecutable(candidate)) {
                    return candidate;
                }
            }
            if (process.platform === "win32") {
                const rawCandidate = node_path_1.default.join(cleanDir, program);
                if (this.isFile(rawCandidate))
                    return rawCandidate;
            }
        }
        return null;
    }
    execSync(command, args, opts) {
        try {
            const res = (0, node_child_process_1.spawnSync)(command, args, {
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
            const child = (0, node_child_process_1.spawn)(command, args, {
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
                            (0, node_child_process_1.spawnSync)("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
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
        return (0, archive_js_1.listTarEntries)(filePath);
    }
    listZipEntries(filePath) {
        return (0, archive_js_1.listZipEntries)(filePath);
    }
    writeStdout(text) {
        process.stdout.write(text);
    }
    writeStderr(text) {
        process.stderr.write(text);
    }
    isPathWithinCwd(entryPath) {
        try {
            const cwdReal = node_fs_1.default.realpathSync(this.cwd());
            const resolved = node_path_1.default.isAbsolute(entryPath)
                ? node_path_1.default.resolve(entryPath)
                : node_path_1.default.resolve(cwdReal, entryPath);
            const targetReal = node_fs_1.default.existsSync(resolved) ? node_fs_1.default.realpathSync(resolved) : resolved;
            const rel = node_path_1.default.relative(cwdReal, targetReal);
            return Boolean(rel) && !rel.startsWith("..") && !node_path_1.default.isAbsolute(rel);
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
exports.NodeRuntimeAdapter = NodeRuntimeAdapter;
//# sourceMappingURL=node.js.map