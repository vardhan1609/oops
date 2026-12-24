/** Platform runtime adapter abstraction enabling Node.js and pure Browser execution. */
import { UnsupportedPlatformError } from "../errors.js";
export class BrowserRuntimeAdapter {
    isBrowser = true;
    platform = "browser";
    pathSep = ":";
    envMap;
    constructor(env = {}) {
        this.envMap = { ...env };
    }
    getEnv() {
        return this.envMap;
    }
    cwd() {
        return "/";
    }
    homedir() {
        return "/home/user";
    }
    tmpdir() {
        return "/tmp";
    }
    username() {
        return "browser";
    }
    pid() {
        return 1;
    }
    ppid() {
        return 0;
    }
    joinPath(...segments) {
        return segments.join("/").replace(/\/+/g, "/");
    }
    resolvePath(...segments) {
        const joined = this.joinPath(...segments);
        const parts = [];
        for (const seg of joined.split("/")) {
            if (!seg || seg === ".")
                continue;
            if (seg === "..")
                parts.pop();
            else
                parts.push(seg);
        }
        return "/" + parts.join("/");
    }
    basename(filePath) {
        const clean = filePath.replace(/\\/g, "/");
        const idx = clean.lastIndexOf("/");
        return idx >= 0 ? clean.slice(idx + 1) : clean;
    }
    dirname(filePath) {
        const clean = filePath.replace(/\\/g, "/");
        const idx = clean.lastIndexOf("/");
        return idx > 0 ? clean.slice(0, idx) : idx === 0 ? "/" : ".";
    }
    relativePath(from, to) {
        const f = this.resolvePath(from);
        const t = this.resolvePath(to);
        if (t.startsWith(f === "/" ? "/" : f + "/")) {
            return t.slice(f === "/" ? 1 : f.length + 1);
        }
        return "../" + t;
    }
    exists() {
        return false;
    }
    isFile() {
        return false;
    }
    isDir() {
        return false;
    }
    isExecutable() {
        return false;
    }
    readFile() {
        throw new UnsupportedPlatformError("Filesystem reads are not supported in browser runtime");
    }
    writeFile() {
        throw new UnsupportedPlatformError("Filesystem writes are not supported in browser runtime");
    }
    appendFile() {
        throw new UnsupportedPlatformError("Filesystem writes are not supported in browser runtime");
    }
    mkdirp() { }
    readDir() {
        return [];
    }
    removeFile() {
        throw new UnsupportedPlatformError("Filesystem mutations are not supported in browser runtime");
    }
    mtimeMs() {
        return 0;
    }
    fileSize() {
        return 0;
    }
    which() {
        return null;
    }
    execSync() {
        throw new UnsupportedPlatformError("Subprocess execution is not supported in browser runtime");
    }
    async execAsync() {
        throw new UnsupportedPlatformError("Subprocess execution is not supported in browser runtime");
    }
    openCommand(target) {
        return `open ${target}`;
    }
    listTarEntries() {
        return [];
    }
    listZipEntries() {
        return [];
    }
    writeStdout(text) {
        console.log(text);
    }
    writeStderr(text) {
        console.error(text);
    }
    isPathWithinCwd(entryPath) {
        const cwd = this.resolvePath(this.cwd());
        const candidate = this.resolvePath(cwd, entryPath);
        const rel = this.relativePath(cwd, candidate);
        return Boolean(rel) && !rel.startsWith("..") && !rel.startsWith("/");
    }
}
let activeRuntime = new BrowserRuntimeAdapter();
export function setRuntime(adapter) {
    activeRuntime = adapter;
}
export function getRuntime() {
    return activeRuntime;
}
//# sourceMappingURL=runtime.js.map