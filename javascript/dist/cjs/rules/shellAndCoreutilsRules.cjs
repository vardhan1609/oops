"use strict";
/** Bundled shell, coreutils, filesystem, history, and locale rules (51 rules). */
Object.defineProperty(exports, "__esModule", { value: true });
exports.shellAndCoreutilsRules = void 0;
const corrector_js_1 = require("../corrector.cjs");
const conf_js_1 = require("../conf.cjs");
const runtime_js_1 = require("../platform/runtime.cjs");
const index_js_1 = require("../shells/index.cjs");
const index_js_2 = require("../specific/index.cjs");
const utils_js_1 = require("../utils.cjs");
const _helpers_js_1 = require("./_helpers.cjs");
// --- dirty_untar helpers ---
const TAR_EXTENSIONS = [
    ".tar",
    ".tar.Z",
    ".tar.bz2",
    ".tar.gz",
    ".tar.lz",
    ".tar.lzma",
    ".tar.xz",
    ".taz",
    ".tb2",
    ".tbz",
    ".tbz2",
    ".tgz",
    ".tlz",
    ".txz",
    ".tz",
];
function isTarExtract(script) {
    if (script.includes("--extract"))
        return true;
    const parts = script.split(/\s+/);
    return parts.length > 1 && parts[1].includes("x");
}
function getTarFile(parts) {
    for (const part of parts) {
        for (const ext of TAR_EXTENSIONS) {
            if (part.endsWith(ext)) {
                return [part, part.slice(0, part.length - ext.length)];
            }
        }
    }
    return null;
}
// --- dirty_unzip helpers ---
function getZipFile(command) {
    for (const part of command.scriptParts.slice(1)) {
        if (!part.startsWith("-")) {
            return part.endsWith(".zip") ? part : `${part}.zip`;
        }
    }
    return null;
}
function isBadZip(filePath) {
    try {
        return (0, runtime_js_1.getRuntime)().listZipEntries(filePath).length > 1;
    }
    catch {
        return false;
    }
}
// --- cd_correction helper ---
function cdMkdirFix(command) {
    const repl = index_js_1.shell.and_("mkdir -p $1", "cd $1");
    return command.script.replace(/^cd (.*)/, repl);
}
function getSubDirs(parent) {
    const rt = (0, runtime_js_1.getRuntime)();
    try {
        return rt
            .readDir(parent)
            .filter((entry) => entry.isDir)
            .map((entry) => entry.name);
    }
    catch {
        return [];
    }
}
// --- fix_file helpers ---
const FIX_FILE_PATTERNS = [
    "^    at {file}:{line}:{col}",
    "^   {file}:{line}:{col}",
    '^  File "{file}", line {line}',
    "^awk: {file}:{line}:",
    "^fatal: bad config file line {line} in {file}",
    "^llc: {file}:{line}:{col}:",
    "^lua: {file}:{line}:",
    "^{file} \\(line {line}\\):",
    "^{file}: line {line}: ",
    "^{file}:{line}:{col}",
    "^{file}:{line}:",
    "at {file} line {line}",
].map((p) => new RegExp(p
    .replace("{file}", "(?<file>[^:\\n]+)")
    .replace("{line}", "(?<line>[0-9]+)")
    .replace("{col}", "(?<col>[0-9]+)"), "m"));
const searchFixFile = (0, utils_js_1.memoize)((output) => {
    if (!output)
        return null;
    const rt = (0, runtime_js_1.getRuntime)();
    for (const re of FIX_FILE_PATTERNS) {
        const m = re.exec(output);
        const file = m?.groups?.file;
        if (file && rt.isFile(file)) {
            return m;
        }
    }
    return null;
});
function formatEditorTemplate(template, vars) {
    return template.replace(/\{(editor|file|line|col)\}/g, (_, key) => vars[key] ?? "");
}
// --- ln_s_order & grep_arguments_order helpers ---
function getActualFile(parts) {
    const rt = (0, runtime_js_1.getRuntime)();
    for (const part of parts.slice(1)) {
        if (rt.isFile(part) || rt.isDir(part))
            return part;
    }
    return null;
}
function getLnDestination(parts) {
    const rt = (0, runtime_js_1.getRuntime)();
    for (const part of parts) {
        if (part !== "ln" && part !== "-s" && part !== "--symbolic" && rt.exists(part)) {
            return part;
        }
    }
    return null;
}
// --- missing_space_before_subcommand helper ---
const getPrefixExecutable = (0, utils_js_1.memoize)((part) => {
    for (const exe of (0, corrector_js_1.getAllExecutables)()) {
        if (exe.length > 1 && part.startsWith(exe))
            return exe;
    }
    return null;
});
// --- no_such_file helper ---
const NO_SUCH_FILE_PATTERNS = [
    /mv: cannot move '[^']*' to '([^']*)': No such file or directory/,
    /mv: cannot move '[^']*' to '([^']*)': Not a directory/,
    /cp: cannot create regular file '([^']*)': No such file or directory/,
    /cp: cannot create regular file '([^']*)': Not a directory/,
];
// --- open helper ---
const URL_TOKENS = [
    ".com",
    ".edu",
    ".info",
    ".io",
    ".ly",
    ".me",
    ".net",
    ".org",
    ".se",
    "www.",
];
const isArgUrl = (cmd) => URL_TOKENS.some((tok) => cmd.script.includes(tok));
// --- path_from_history helpers ---
const PATH_HISTORY_PATTERNS = [
    /no such file or directory: (.*)$/,
    /cannot access '(.*)': No such file or directory/,
    /: (.*): No such file or directory/,
    /can't cd to (.*)$/,
];
const getHistoryDestination = (0, utils_js_1.memoize)((cmd) => {
    const output = cmd.output ?? "";
    for (const re of PATH_HISTORY_PATTERNS) {
        const m = re.exec(output);
        if (m && cmd.scriptParts.includes(m[1]))
            return m[1];
    }
    return null;
});
function getAllAbsolutePathsFromHistory(cmd) {
    const counts = new Map();
    for (const line of (0, _helpers_js_1.getValidHistoryWithoutCurrent)(cmd)) {
        for (const raw of index_js_1.shell.splitCommand(line).slice(1)) {
            let param = raw;
            if (param.startsWith("/") || param.startsWith("~")) {
                if (param.endsWith("/"))
                    param = param.slice(0, -1);
                counts.set(param, (counts.get(param) ?? 0) + 1);
            }
        }
    }
    return Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([p]) => p);
}
// --- port_already_in_use helpers ---
const PORT_PATTERNS = [
    /bind on address \('.*', (?<port>\d+)\)/,
    /Unable to bind [^ ]*:(?<port>\d+)/,
    /can't listen on port (?<port>\d+)/,
    /listen EADDRINUSE [^ ]*:(?<port>\d+)/,
];
const getPidByPort = (0, utils_js_1.memoize)((port) => {
    const lines = (0, _helpers_js_1.runCommandLines)(["lsof", "-i", `:${port}`]);
    if (lines.length > 1) {
        const cols = lines[1].trim().split(/\s+/);
        if (cols.length > 1)
            return cols[1];
    }
    return null;
});
const getUsedPort = (0, utils_js_1.memoize)((cmd) => {
    const output = cmd.output ?? "";
    for (const re of PORT_PATTERNS) {
        const m = re.exec(output);
        if (m?.groups?.port)
            return m.groups.port;
    }
    return null;
});
// --- ssh_known_hosts helper ---
function isSafeKnownHostsFile(filepath) {
    try {
        const rt = (0, runtime_js_1.getRuntime)();
        const resolved = rt.resolvePath((0, _helpers_js_1.expandUserHome)(filepath));
        return rt.basename(resolved).includes("known_hosts") && rt.isFile(resolved);
    }
    catch {
        return false;
    }
}
// --- sudo patterns ---
const SUDO_PATTERNS = [
    "permission denied",
    "eacces",
    "pkg: insufficient privileges",
    "you cannot perform this operation unless you are root",
    "non-root users cannot",
    "operation not permitted",
    "not super-user",
    "superuser privilege",
    "root privilege",
    "this command has to be run under the root user.",
    "this operation requires root.",
    "requested operation requires superuser privilege",
    "must be run as root",
    "must run as root",
    "must be superuser",
    "must be root",
    "need to be root",
    "need root",
    "needs to be run as root",
    "only root can ",
    "you don't have access to the history db.",
    "authentication is required",
    "edspermissionerror",
    "you don't have write permissions",
    "use `sudo`",
    "sudorequirederror",
    "error: insufficient privileges",
    "updatedb: can not open a temporary file",
];
// --- switch_lang layouts and helpers ---
const TARGET_LAYOUT = 'qwertyuiop[]asdfghjkl;\'zxcvbnm,./QWERTYUIOP{}ASDFGHJKL:"ZXCVBNM<>?';
const GREEK_LAYOUT = ';ςερτυθιοπ[]ασδφγηξκλ΄ζχψωβνμ,./:΅ΕΡΤΥΘΙΟΠ{}ΑΣΔΦΓΗΞΚΛ¨"ΖΧΨΩΒΝΜ<>?';
const KOREAN_LAYOUT = 'ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ[]ㅁㄴㅇㄹㅎㅗㅓㅏㅣ;\'ㅋㅌㅊㅍㅠㅜㅡ,./ㅃㅉㄸㄲㅆㅛㅕㅑㅒㅖ{}ㅁㄴㅇㄹㅎㅗㅓㅏㅣ:"ㅋㅌㅊㅍㅠㅜㅡ<>?';
const SOURCE_LAYOUTS = [
    "йцукенгшщзхъфывапролджэячсмитьбю.ЙЦУКЕНГШЩЗХЪФЫВАПРОЛДЖЭЯЧСМИТЬБЮ,",
    "йцукенгшщзхїфівапролджєячсмитьбю.ЙЦУКЕНГШЩЗХЇФІВАПРОЛДЖЄЯЧСМИТЬБЮ,",
    "ضصثقفغعهخحجچشسیبلاتنمکگظطزرذدپو./ًٌٍَُِّْ][}{ؤئيإأآة»«:؛كٓژٰ\u200cٔء><؟",
    '/"קראטוןםפ][שדגכעיחלךף,זסבהנמצתץ.QWERTYUIOP{}ASDFGHJKL:"ZXCVBNM<>?'.replace('/"', "/'"),
    GREEK_LAYOUT,
    KOREAN_LAYOUT,
];
const GREEK_MAP = {
    ";": "q",
    "ς": "w",
    "ε": "e",
    "ρ": "r",
    "τ": "t",
    "υ": "y",
    "θ": "u",
    "ι": "i",
    "ο": "o",
    "π": "p",
    "[": "[",
    "]": "]",
    "α": "a",
    "σ": "s",
    "δ": "d",
    "φ": "f",
    "γ": "g",
    "η": "h",
    "ξ": "j",
    "κ": "k",
    "λ": "l",
    "΄": "'",
    "ζ": "z",
    "χ": "x",
    "ψ": "c",
    "ω": "v",
    "β": "b",
    "ν": "n",
    "μ": "m",
    ",": ",",
    ".": ".",
    "/": "/",
    ":": "Q",
    "΅": "W",
    "Ε": "E",
    "Ρ": "R",
    "Τ": "T",
    "Υ": "Y",
    "Θ": "U",
    "Ι": "I",
    "Ο": "O",
    "Π": "P",
    "{": "{",
    "}": "}",
    "Α": "A",
    "Σ": "S",
    "Δ": "D",
    "Φ": "F",
    "Γ": "G",
    "Η": "H",
    "Ξ": "J",
    "Κ": "K",
    "Λ": "L",
    "¨": ":",
    '"': '"',
    "Ζ": "Z",
    "Χ": "X",
    "Ψ": "C",
    "Ω": "V",
    "Β": "B",
    "Ν": "N",
    "Μ": "M",
    "<": "<",
    ">": ">",
    "?": "?",
    "ά": "a",
    "έ": "e",
    "ύ": "y",
    "ί": "i",
    "ό": "o",
    "ή": "h",
    "ώ": "v",
    "Ά": "A",
    "Έ": "E",
    "Ύ": "Y",
    "Ί": "I",
    "Ό": "O",
    "Ή": "H",
    "Ώ": "V",
};
const HEAD_LIST = [
    "ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ", "ㅆ",
    "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
];
const BODY_LIST = [
    "ㅏ", "ㅐ", "ㅑ", "ㅒ", "ㅓ", "ㅔ", "ㅕ", "ㅖ", "ㅗ", "ㅘ", "ㅙ",
    "ㅚ", "ㅛ", "ㅜ", "ㅝ", "ㅞ", "ㅟ", "ㅠ", "ㅡ", "ㅢ", "ㅣ",
];
const TAIL_LIST = [
    " ", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ", "ㄻ",
    "ㄼ", "ㄽ", "ㄾ", "ㄿ", "ㅀ", "ㅁ", "ㅂ", "ㅄ", "ㅅ", "ㅆ", "ㅇ", "ㅈ",
    "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
];
const DOUBLE_LIST = [
    "ㅘ", "ㅙ", "ㅚ", "ㅝ", "ㅞ", "ㅟ", "ㅢ", "ㄳ", "ㄵ", "ㄶ", "ㄺ",
    "ㄻ", "ㄼ", "ㄽ", "ㄾ", "ㅀ", "ㅄ",
];
const DOUBLE_MOD_LIST = [
    "ㅗㅏ", "ㅗㅐ", "ㅗㅣ", "ㅜㅓ", "ㅜㅔ", "ㅜㅣ", "ㅡㅣ", "ㄱㅅ",
    "ㄴㅈ", "ㄴㅎ", "ㄹㄱ", "ㄹㅁ", "ㄹㅂ", "ㄹㅅ", "ㄹㅌ", "ㄹㅎ", "ㅂㅅ",
];
const getMatchedLayout = (0, utils_js_1.memoize)((script) => {
    const parts = script.split(" ");
    for (const layout of SOURCE_LAYOUTS) {
        const ok = parts.every((part) => Array.from(part).every((ch) => layout.includes(ch) || "-_".includes(ch)));
        if (ok)
            return layout;
    }
    return null;
});
function switchScript(script, layout) {
    if (layout === GREEK_LAYOUT) {
        return Array.from(script)
            .map((ch) => GREEK_MAP[ch] ?? ch)
            .join("");
    }
    return Array.from(script)
        .map((ch) => {
        const idx = layout.indexOf(ch);
        return idx !== -1 ? TARGET_LAYOUT[idx] : ch;
    })
        .join("");
}
function isKorean(script) {
    return Array.from(script).some((ch) => {
        const code = ch.charCodeAt(0);
        return ((code >= 0x3131 && code <= 0x314e) ||
            (code >= 0x314f && code <= 0x3163) ||
            (code >= 0xac00 && code <= 0xd7a3));
    });
}
function decomposeKorean(script) {
    const changeDouble = (ch) => {
        const idx = DOUBLE_LIST.indexOf(ch);
        return idx !== -1 ? DOUBLE_MOD_LIST[idx] : ch;
    };
    let out = "";
    const gaCode = "가".charCodeAt(0);
    for (const ch of script) {
        const code = ch.charCodeAt(0);
        if (code >= gaCode && code <= "힣".charCodeAt(0)) {
            const ordCh = code - gaCode;
            const hd = Math.floor(ordCh / 588);
            const bd = Math.floor((ordCh - 588 * hd) / 28);
            const tl = ordCh - 588 * hd - 28 * bd;
            for (const jamo of [HEAD_LIST[hd], BODY_LIST[bd], TAIL_LIST[tl]]) {
                if (jamo !== " ")
                    out += changeDouble(jamo);
            }
        }
        else {
            out += changeDouble(ch);
        }
    }
    return out;
}
exports.shellAndCoreutilsRules = [
    {
        name: "ag_literal",
        match: (0, utils_js_1.forApp)(["ag"], (cmd) => (cmd.output ?? "").endsWith("run ag with -Q\n")),
        getNewCommand: (cmd) => cmd.script.replace("ag", "ag -Q"),
    },
    {
        name: "cat_dir",
        match: (0, utils_js_1.forApp)(["cat"], (cmd) => (cmd.output ?? "").startsWith("cat: ") && (0, runtime_js_1.getRuntime)().isDir(cmd.scriptParts[1] ?? ""), 1),
        getNewCommand: (cmd) => cmd.script.replace("cat", "ls"),
    },
    {
        name: "cd_correction",
        match: (0, index_js_2.sudoSupportMatch)((0, utils_js_1.forApp)(["cd"], (cmd) => (0, _helpers_js_1.cdFailureMatch)(cmd))),
        getNewCommand: (0, index_js_2.sudoSupportFix)((cmd) => {
            const rt = (0, runtime_js_1.getRuntime)();
            const targetRaw = cmd.scriptParts[1] ?? "";
            const sep = rt.platform === "win32" && targetRaw.includes("\\") ? "\\" : "/";
            let dest = targetRaw.split(sep);
            if (dest.length > 0 && dest.at(-1) === "")
                dest = dest.slice(0, -1);
            let cwd;
            if (dest.length > 0 && dest[0] === "") {
                cwd = sep;
                dest = dest.slice(1);
            }
            else {
                cwd = rt.cwd();
            }
            for (const directory of dest) {
                if (directory === ".")
                    continue;
                if (directory === "..") {
                    cwd = rt.dirname(cwd);
                    continue;
                }
                const best = (0, utils_js_1.getCloseMatches)(directory, getSubDirs(cwd), undefined, 0.6);
                if (best.length > 0) {
                    cwd = rt.joinPath(cwd, best[0]);
                }
                else {
                    return cdMkdirFix(cmd);
                }
            }
            return `cd "${cwd}"`;
        }),
    },
    {
        name: "cd_cs",
        priority: 900,
        match: (cmd) => cmd.scriptParts[0] === "cs",
        getNewCommand: (cmd) => "cd" + cmd.script.slice(2),
    },
    {
        name: "cd_mkdir",
        match: (0, index_js_2.sudoSupportMatch)((0, utils_js_1.forApp)(["cd"], (cmd) => (0, _helpers_js_1.cdFailureMatch)(cmd))),
        getNewCommand: (0, index_js_2.sudoSupportFix)((cmd) => cdMkdirFix(cmd)),
    },
    {
        name: "cd_parent",
        match: (cmd) => cmd.script === "cd..",
        getNewCommand: () => "cd ..",
    },
    {
        name: "chmod_x",
        match: (cmd) => {
            const parts = cmd.scriptParts;
            const rt = (0, runtime_js_1.getRuntime)();
            return (cmd.script.startsWith("./") &&
                parts.length > 0 &&
                (cmd.output ?? "").toLowerCase().includes("permission denied") &&
                rt.exists(parts[0]) &&
                !rt.isExecutable(parts[0]));
        },
        getNewCommand: (cmd) => index_js_1.shell.and_(`chmod +x ${cmd.scriptParts[0].slice(2)}`, cmd.script),
    },
    {
        name: "cp_create_destination",
        match: (0, utils_js_1.forApp)(["cp", "mv"], (cmd) => {
            const output = cmd.output ?? "";
            return (output.includes("No such file or directory") ||
                (output.startsWith("cp: directory") && output.trimEnd().endsWith("does not exist")));
        }),
        getNewCommand: (cmd) => index_js_1.shell.and_(`mkdir -p ${cmd.scriptParts.at(-1) ?? ""}`, cmd.script),
    },
    {
        name: "cp_omitting_directory",
        match: (0, index_js_2.sudoSupportMatch)((0, utils_js_1.forApp)(["cp"], (cmd) => {
            const lower = (cmd.output ?? "").toLowerCase();
            return lower.includes("omitting directory") || lower.includes("is a directory");
        })),
        getNewCommand: (0, index_js_2.sudoSupportFix)((cmd) => cmd.script.replace(/^cp/, "cp -a")),
    },
    {
        name: "dirty_untar",
        match: (0, utils_js_1.forApp)(["tar"], (cmd) => !cmd.script.includes("-C") &&
            isTarExtract(cmd.script) &&
            getTarFile(cmd.scriptParts) !== null),
        getNewCommand: (cmd) => {
            const tarInfo = getTarFile(cmd.scriptParts);
            const targetDir = index_js_1.shell.quote(tarInfo[1]);
            return index_js_1.shell.and_(`mkdir -p ${targetDir}`, `${cmd.script} -C ${targetDir}`);
        },
        sideEffect: (oldCmd) => {
            const tarInfo = getTarFile(oldCmd.scriptParts);
            if (!tarInfo)
                return;
            const entries = (0, runtime_js_1.getRuntime)().listTarEntries(tarInfo[0]);
            (0, _helpers_js_1.removeExtractedFiles)(entries);
        },
    },
    {
        name: "dirty_unzip",
        requiresOutput: false,
        match: (0, utils_js_1.forApp)(["unzip"], (cmd) => {
            if (cmd.script.includes("-d"))
                return false;
            const zipFile = getZipFile(cmd);
            return Boolean(zipFile && isBadZip(zipFile));
        }),
        getNewCommand: (cmd) => {
            const zipFile = getZipFile(cmd) ?? "";
            return `${cmd.script} -d ${index_js_1.shell.quote(zipFile.slice(0, -4))}`;
        },
        sideEffect: (oldCmd) => {
            const zipFile = getZipFile(oldCmd);
            if (!zipFile)
                return;
            const entries = (0, runtime_js_1.getRuntime)().listZipEntries(zipFile);
            (0, _helpers_js_1.removeExtractedFiles)(entries);
        },
    },
    {
        name: "dry",
        priority: 900,
        match: (cmd) => {
            const parts = cmd.scriptParts;
            return parts.length >= 2 && parts[0] === parts[1];
        },
        getNewCommand: (cmd) => cmd.scriptParts.slice(1).join(" "),
    },
    {
        name: "fix_alt_space",
        match: (0, index_js_2.sudoSupportMatch)((cmd) => (cmd.output ?? "").toLowerCase().includes("command not found") &&
            cmd.script.includes("\u00a0")),
        getNewCommand: (0, index_js_2.sudoSupportFix)((cmd) => cmd.script.replace(/\u00a0/g, " ")),
    },
    {
        name: "fix_file",
        match: (cmd) => {
            const env = (0, runtime_js_1.getRuntime)().getEnv();
            return Boolean(env.EDITOR && searchFixFile(cmd.output) !== null);
        },
        getNewCommand: (0, utils_js_1.defaultSettings)({ fixlinecmd: "{editor} {file} +{line}", fixcolcmd: null }, (cmd) => {
            const matched = searchFixFile(cmd.output);
            const editor = (0, runtime_js_1.getRuntime)().getEnv().EDITOR ?? "";
            const vars = {
                editor,
                file: matched.groups?.file,
                line: matched.groups?.line,
                col: matched.groups?.col,
            };
            const fixcol = conf_js_1.settings.data.fixcolcmd;
            const fixline = conf_js_1.settings.data.fixlinecmd ?? "{editor} {file} +{line}";
            const editorCall = fixcol && matched.groups?.col !== undefined
                ? formatEditorTemplate(fixcol, vars)
                : formatEditorTemplate(fixline, vars);
            return index_js_1.shell.and_(editorCall, cmd.script);
        }),
    },
    {
        name: "grep_arguments_order",
        match: (0, utils_js_1.forApp)(["grep", "egrep"], (cmd) => (cmd.output ?? "").includes(": No such file or directory") &&
            getActualFile(cmd.scriptParts) !== null),
        getNewCommand: (cmd) => {
            const parts = cmd.scriptParts;
            const actualFile = getActualFile(parts);
            const idx = parts.indexOf(actualFile);
            if (idx !== -1) {
                parts.splice(idx, 1);
                parts.push(actualFile);
            }
            return parts.join(" ");
        },
    },
    {
        name: "grep_recursive",
        match: (0, utils_js_1.forApp)(["grep"], (cmd) => (cmd.output ?? "").toLowerCase().includes("is a directory")),
        getNewCommand: (cmd) => `grep -r ${cmd.script.slice(5)}`,
    },
    {
        name: "has_exists_script",
        match: (0, index_js_2.sudoSupportMatch)((cmd) => {
            const parts = cmd.scriptParts;
            return (parts.length > 0 &&
                (0, runtime_js_1.getRuntime)().exists(parts[0]) &&
                (cmd.output ?? "").includes("command not found"));
        }),
        getNewCommand: (0, index_js_2.sudoSupportFix)((cmd) => `./${cmd.script}`),
    },
    {
        name: "history",
        priority: 9999,
        match: (cmd) => (0, utils_js_1.getCloseMatches)(cmd.script, (0, _helpers_js_1.getValidHistoryWithoutCurrent)(cmd)).length > 0,
        getNewCommand: (cmd) => (0, utils_js_1.getClosest)(cmd.script, (0, _helpers_js_1.getValidHistoryWithoutCurrent)(cmd)),
    },
    {
        name: "ifconfig_device_not_found",
        match: (0, utils_js_1.forApp)(["ifconfig"], (cmd) => (cmd.output ?? "").includes("error fetching interface information: Device not found")),
        getNewCommand: (cmd) => {
            const rawIface = (cmd.output ?? "").split(" ")[0] ?? "";
            const iface = rawIface.slice(0, -1);
            const possible = (0, _helpers_js_1.runCommandLines)(["ifconfig", "-a"])
                .filter((line) => line && !line.startsWith(" "))
                .map((line) => line.split(" ")[0])
                .filter(Boolean);
            return (0, utils_js_1.replaceCommand)(cmd, iface, possible);
        },
    },
    {
        name: "ln_no_hard_link",
        match: (0, index_js_2.sudoSupportMatch)((cmd) => {
            const parts = cmd.scriptParts;
            return (parts[0] === "ln" && (cmd.output ?? "").endsWith("hard link not allowed for directory"));
        }),
        getNewCommand: (0, index_js_2.sudoSupportFix)((cmd) => cmd.script.replace(/^ln /, "ln -s ")),
    },
    {
        name: "ln_s_order",
        match: (0, index_js_2.sudoSupportMatch)((cmd) => {
            const parts = cmd.scriptParts;
            return (parts[0] === "ln" &&
                parts.some((p) => p === "-s" || p === "--symbolic") &&
                (cmd.output ?? "").includes("File exists") &&
                getLnDestination(parts) !== null);
        }),
        getNewCommand: (0, index_js_2.sudoSupportFix)((cmd) => {
            const parts = cmd.scriptParts;
            const dest = getLnDestination(parts);
            const idx = parts.indexOf(dest);
            if (idx !== -1) {
                parts.splice(idx, 1);
                parts.push(dest);
            }
            return parts.join(" ");
        }),
    },
    {
        name: "long_form_help",
        enabledByDefault: true,
        priority: 5000,
        match: (cmd) => {
            const output = cmd.output ?? "";
            const helpRe = /(?:Run|Try) '([^']+)'(?: or '[^']+')? for (?:details|more information)\./i;
            return helpRe.test(output) || output.includes("--help");
        },
        getNewCommand: (cmd) => {
            const output = cmd.output ?? "";
            const sensitive = /(?:Run|Try) '([^']+)'(?: or '[^']+')? for (?:details|more information)\./;
            if (sensitive.test(output)) {
                const m = /(?:Run|Try) '([^']+)'(?: or '[^']+')? for (?:details|more information)\./i.exec(output);
                if (m)
                    return m[1];
            }
            return (0, utils_js_1.replaceArgument)(cmd.script, "-h", "--help");
        },
    },
    {
        name: "ls_all",
        match: (0, utils_js_1.forApp)(["ls"], (cmd) => (cmd.output ?? "").trim() === ""),
        getNewCommand: (cmd) => ["ls", "-A", ...cmd.scriptParts.slice(1)].join(" "),
    },
    {
        name: "ls_lah",
        match: (0, utils_js_1.forApp)(["ls"], (cmd) => cmd.scriptParts.length > 0 && !cmd.script.includes("ls -")),
        getNewCommand: (cmd) => {
            const parts = cmd.scriptParts;
            parts[0] = "ls -lah";
            return parts.join(" ");
        },
    },
    {
        name: "man",
        match: (0, utils_js_1.forApp)(["man"], () => true, 1),
        getNewCommand: (cmd) => {
            if (cmd.script.includes("3"))
                return cmd.script.replace("3", "2");
            if (cmd.script.includes("2"))
                return cmd.script.replace("2", "3");
            const lastArg = cmd.scriptParts.at(-1) ?? "";
            const helpCommand = `${lastArg} --help`;
            if ((cmd.output ?? "").trim() === `No manual entry for ${lastArg}`) {
                return [helpCommand];
            }
            const split2 = cmd.scriptParts;
            const split3 = [...split2];
            split2.splice(1, 0, " 2 ");
            split3.splice(1, 0, " 3 ");
            return [split3.join(""), split2.join(""), helpCommand];
        },
    },
    {
        name: "man_no_space",
        priority: 2000,
        match: (cmd) => cmd.script.startsWith("man") &&
            (cmd.output ?? "").toLowerCase().includes("command not found"),
        getNewCommand: (cmd) => `man ${cmd.script.slice(3)}`,
    },
    {
        name: "missing_space_before_subcommand",
        priority: 4000,
        match: (cmd) => {
            const parts = cmd.scriptParts;
            if (parts.length === 0)
                return false;
            const executables = (0, corrector_js_1.getAllExecutables)();
            return !executables.includes(parts[0]) && Boolean(getPrefixExecutable(parts[0]));
        },
        getNewCommand: (cmd) => {
            const exe = getPrefixExecutable(cmd.scriptParts[0]);
            return cmd.script.replace(exe, `${exe} `);
        },
    },
    {
        name: "mkdir_p",
        match: (0, index_js_2.sudoSupportMatch)((cmd) => cmd.script.includes("mkdir") &&
            (cmd.output ?? "").includes("No such file or directory")),
        getNewCommand: (0, index_js_2.sudoSupportFix)((cmd) => cmd.script.replace(/\bmkdir (.*)/, "mkdir -p $1")),
    },
    {
        name: "no_command",
        priority: 3000,
        match: (0, index_js_2.sudoSupportMatch)((cmd) => {
            const parts = cmd.scriptParts;
            const output = cmd.output ?? "";
            return (parts.length > 0 &&
                !(0, utils_js_1.which)(parts[0]) &&
                (output.includes("not found") || output.includes("is not recognized as")) &&
                (0, utils_js_1.getCloseMatches)(parts[0], (0, corrector_js_1.getAllExecutables)()).length > 0);
        }),
        getNewCommand: (0, index_js_2.sudoSupportFix)((cmd) => {
            const oldCmd = cmd.scriptParts[0];
            const used = (0, _helpers_js_1.getValidHistoryWithoutCurrent)(cmd).map((s) => s.split(" ")[0]);
            const alreadyUsed = (0, utils_js_1.getClosest)(oldCmd, used, undefined, false);
            const newCmds = alreadyUsed ? [alreadyUsed] : [];
            for (const candidate of (0, utils_js_1.getCloseMatches)(oldCmd, (0, corrector_js_1.getAllExecutables)())) {
                if (!newCmds.includes(candidate))
                    newCmds.push(candidate);
            }
            return newCmds.map((c) => cmd.script.replace(oldCmd, c));
        }),
    },
    {
        name: "no_such_file",
        match: (cmd) => {
            const output = cmd.output ?? "";
            return NO_SUCH_FILE_PATTERNS.some((re) => re.test(output));
        },
        getNewCommand: (cmd) => {
            const output = cmd.output ?? "";
            for (const re of NO_SUCH_FILE_PATTERNS) {
                const m = re.exec(output);
                if (m) {
                    const filePath = m[1];
                    const targetDir = filePath.slice(0, filePath.lastIndexOf("/"));
                    return index_js_1.shell.and_(`mkdir -p ${targetDir}`, cmd.script);
                }
            }
            return null;
        },
    },
    {
        name: "open",
        match: (0, utils_js_1.forApp)(["open", "xdg-open", "gnome-open", "kde-open"], (cmd) => {
            const output = (cmd.output ?? "").trim();
            return (isArgUrl(cmd) || (output.startsWith("The file ") && output.endsWith(" does not exist.")));
        }),
        getNewCommand: (cmd) => {
            const output = (cmd.output ?? "").trim();
            if (isArgUrl(cmd)) {
                return [cmd.script.replace("open ", "open http://")];
            }
            if (output.startsWith("The file ") && output.endsWith(" does not exist.")) {
                const arg = cmd.script.slice(cmd.script.indexOf(" ") + 1);
                return [index_js_1.shell.and_(`touch ${arg}`, cmd.script), index_js_1.shell.and_(`mkdir ${arg}`, cmd.script)];
            }
            return [];
        },
    },
    {
        name: "path_from_history",
        priority: 800,
        match: (cmd) => Boolean(getHistoryDestination(cmd)),
        getNewCommand: (cmd) => {
            const destination = getHistoryDestination(cmd);
            const rt = (0, runtime_js_1.getRuntime)();
            return getAllAbsolutePathsFromHistory(cmd)
                .filter((p) => p.endsWith(destination) && rt.exists((0, _helpers_js_1.expandUserHome)(p)))
                .map((p) => (0, utils_js_1.replaceArgument)(cmd.script, destination, p));
        },
    },
    {
        name: "port_already_in_use",
        enabledByDefault: () => Boolean((0, utils_js_1.which)("lsof")),
        match: (cmd) => {
            const port = getUsedPort(cmd);
            return Boolean(port && getPidByPort(port));
        },
        getNewCommand: (cmd) => {
            const port = getUsedPort(cmd);
            const pid = getPidByPort(port);
            return index_js_1.shell.and_(`kill ${pid}`, cmd.script);
        },
    },
    {
        name: "prove_recursively",
        match: (0, utils_js_1.forApp)(["prove"], (cmd) => {
            const parts = cmd.scriptParts.slice(1);
            const isRecursive = (p) => p === "--recurse" || (!p.startsWith("--") && p.startsWith("-") && p.includes("r"));
            const isDirArg = (p) => !p.startsWith("-") && (0, runtime_js_1.getRuntime)().isDir(p);
            return ((cmd.output ?? "").includes("NOTESTS") &&
                !parts.some(isRecursive) &&
                parts.some(isDirArg));
        }),
        getNewCommand: (cmd) => {
            const parts = cmd.scriptParts;
            parts.splice(1, 0, "-r");
            return parts.join(" ");
        },
    },
    {
        name: "quotation_marks",
        match: (cmd) => cmd.script.includes("'") && cmd.script.includes('"'),
        getNewCommand: (cmd) => cmd.script.replace(/'/g, '"'),
    },
    {
        name: "remove_shell_prompt_literal",
        match: (cmd) => (cmd.output ?? "").includes("$: command not found") &&
            /^[\s]*\$ [\S]+/.test(cmd.script),
        getNewCommand: (cmd) => cmd.script.replace(/^[$ ]+/, ""),
    },
    {
        name: "remove_trailing_cedilla",
        match: (cmd) => cmd.script.endsWith("ç"),
        getNewCommand: (cmd) => cmd.script.slice(0, -1),
    },
    {
        name: "rm_dir",
        match: (0, index_js_2.sudoSupportMatch)((cmd) => cmd.script.includes("rm") && (cmd.output ?? "").toLowerCase().includes("is a directory")),
        getNewCommand: (0, index_js_2.sudoSupportFix)((cmd) => {
            const args = cmd.script.includes("hdfs") ? "-r" : "-rf";
            return cmd.script.replace(/\brm (.*)/, `rm ${args} $1`);
        }),
    },
    {
        name: "rm_root",
        enabledByDefault: false,
        match: (0, index_js_2.sudoSupportMatch)((cmd) => {
            const parts = cmd.scriptParts;
            return (parts.length > 0 &&
                parts.includes("rm") &&
                parts.includes("/") &&
                !cmd.script.includes("--no-preserve-root") &&
                (cmd.output ?? "").includes("--no-preserve-root"));
        }),
        getNewCommand: (0, index_js_2.sudoSupportFix)((cmd) => `${cmd.script} --no-preserve-root`),
    },
    {
        name: "sed_unterminated_s",
        match: (0, utils_js_1.forApp)(["sed"], (cmd) => (cmd.output ?? "").includes("unterminated `s' command")),
        getNewCommand: (cmd) => {
            const parts = index_js_1.shell.splitCommand(cmd.script);
            for (let i = 0; i < parts.length; i++) {
                const part = parts[i];
                if ((part.startsWith("s/") || part.startsWith("-es/")) && !part.endsWith("/")) {
                    parts[i] = `${part}/`;
                }
            }
            return parts.map((p) => index_js_1.shell.quote(p)).join(" ");
        },
    },
    {
        name: "sl_ls",
        match: (cmd) => cmd.script === "sl",
        getNewCommand: () => "ls",
    },
    {
        name: "ssh_known_hosts",
        match: (0, utils_js_1.forApp)(["ssh", "scp"], (cmd) => {
            if (!cmd.script || (!cmd.script.startsWith("ssh") && !cmd.script.startsWith("scp"))) {
                return false;
            }
            const output = cmd.output ?? "";
            return [
                /WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!/,
                /WARNING: POSSIBLE DNS SPOOFING DETECTED!/,
                /Warning: the \S+ host key for '([^']+)' differs from the key for the IP address '([^']+)'/,
            ].some((re) => re.test(output));
        }),
        getNewCommand: (cmd) => cmd.script,
        sideEffect: (oldCmd) => {
            const rt = (0, runtime_js_1.getRuntime)();
            const offendingRe = /(?:Offending (?:key for IP|\S+ key)|Matching host key) in (.+?):(\d+)/gm;
            let m;
            while ((m = offendingRe.exec(oldCmd.output ?? "")) !== null) {
                const filepath = m[1];
                const lineno = Number.parseInt(m[2], 10);
                if (!isSafeKnownHostsFile(filepath))
                    continue;
                const target = rt.resolvePath((0, _helpers_js_1.expandUserHome)(filepath));
                const raw = rt.readFile(target);
                const endsWithNewline = raw.endsWith("\n");
                const lines = raw.split(/\r?\n/);
                if (endsWithNewline && lines.at(-1) === "")
                    lines.pop();
                if (lineno >= 1 && lineno <= lines.length) {
                    lines.splice(lineno - 1, 1);
                    const rebuilt = lines.length > 0 ? lines.join("\n") + (endsWithNewline ? "\n" : "") : "";
                    rt.writeFile(target, rebuilt);
                }
            }
        },
    },
    {
        name: "sudo",
        match: (cmd) => {
            const parts = cmd.scriptParts;
            if (parts.length > 0 && !parts.includes("&&") && parts[0] === "sudo") {
                return false;
            }
            const lower = (cmd.output ?? "").toLowerCase();
            return SUDO_PATTERNS.some((p) => lower.includes(p));
        },
        getNewCommand: (cmd) => {
            if (cmd.script.includes("&&")) {
                const inner = cmd.scriptParts.filter((p) => p !== "sudo").join(" ");
                return `sudo sh -c "${inner}"`;
            }
            if (cmd.script.includes(">")) {
                const escaped = cmd.script.replace(/"/g, '\\"');
                return `sudo sh -c "${escaped}"`;
            }
            return `sudo ${cmd.script}`;
        },
    },
    {
        name: "sudo_command_from_user_path",
        match: (0, utils_js_1.forApp)(["sudo"], (cmd) => {
            if (!(cmd.output ?? "").includes("command not found"))
                return false;
            const name = /sudo: (.*): command not found/.exec(cmd.output ?? "")?.[1];
            return Boolean(name && (0, utils_js_1.which)(name));
        }),
        getNewCommand: (cmd) => {
            const name = /sudo: (.*): command not found/.exec(cmd.output ?? "")?.[1] ?? "";
            return (0, utils_js_1.replaceArgument)(cmd.script, name, `env "PATH=$PATH" ${name}`);
        },
    },
    {
        name: "switch_lang",
        match: (cmd) => {
            if (!(cmd.output ?? "").includes("not found"))
                return false;
            if (isKorean(cmd.script))
                return true;
            const layout = getMatchedLayout(cmd.script);
            return Boolean(layout && switchScript(cmd.script, layout) !== (0, utils_js_1.getAlias)());
        },
        getNewCommand: (cmd) => {
            const script = isKorean(cmd.script) ? decomposeKorean(cmd.script) : cmd.script;
            const layout = getMatchedLayout(script);
            if (!layout)
                return script;
            return switchScript(script, layout);
        },
    },
    {
        name: "systemctl",
        match: (0, index_js_2.sudoSupportMatch)((0, utils_js_1.forApp)(["systemctl"], (cmd) => {
            const parts = cmd.scriptParts;
            return (parts.length > 0 &&
                (cmd.output ?? "").includes("Unknown operation '") &&
                parts.length - parts.indexOf("systemctl") === 3);
        })),
        getNewCommand: (0, index_js_2.sudoSupportFix)((cmd) => {
            const parts = cmd.scriptParts;
            const n = parts.length;
            [parts[n - 1], parts[n - 2]] = [parts[n - 2], parts[n - 1]];
            return parts.join(" ");
        }),
    },
    {
        name: "touch",
        match: (0, utils_js_1.forApp)(["touch"], (cmd) => (cmd.output ?? "").includes("No such file or directory")),
        getNewCommand: (cmd) => {
            const pathMatch = /touch: (?:cannot touch ')?(.+)\/.+'?:/.exec(cmd.output ?? "")?.[1] ?? "";
            return index_js_1.shell.and_(`mkdir -p ${pathMatch}`, cmd.script);
        },
    },
    {
        name: "unknown_command",
        match: (cmd) => {
            const output = cmd.output ?? "";
            return /([^:]*): Unknown command.*/.test(output) && /Did you mean ([^?]*)?/.test(output);
        },
        getNewCommand: (cmd) => {
            const output = cmd.output ?? "";
            const broken = /([^:]*): Unknown command.*/.exec(output)?.[1] ?? "";
            const matched = Array.from(output.matchAll(/Did you mean ([^?]*)?/g)).map((m) => m[1]);
            return (0, utils_js_1.replaceCommand)(cmd, broken, matched);
        },
    },
    {
        name: "unsudo",
        match: (cmd) => {
            const parts = cmd.scriptParts;
            if (parts.length > 0 && parts[0] !== "sudo")
                return false;
            const lower = (cmd.output ?? "").toLowerCase();
            return lower.includes("you cannot perform this operation as root");
        },
        getNewCommand: (cmd) => cmd.scriptParts.slice(1).join(" "),
    },
    {
        name: "whois",
        match: (0, utils_js_1.forApp)(["whois"], () => true, 1),
        getNewCommand: (cmd) => {
            const urlStr = cmd.scriptParts[1] ?? "";
            if (cmd.script.includes("/")) {
                let netloc = "";
                try {
                    netloc = new URL(urlStr).host;
                }
                catch {
                    netloc = "";
                }
                return `whois ${netloc}`;
            }
            if (cmd.script.includes(".")) {
                const pathParts = urlStr.split(".");
                return Array.from({ length: Math.max(0, pathParts.length - 1) }, (_, i) => `whois ${pathParts.slice(i + 1).join(".")}`);
            }
            return [];
        },
    },
    {
        name: "wrong_hyphen_before_subcommand",
        priority: 4500,
        requiresOutput: false,
        match: (0, index_js_2.sudoSupportMatch)((cmd) => {
            const parts = cmd.scriptParts;
            if (parts.length === 0)
                return false;
            const first = parts[0];
            const executables = (0, corrector_js_1.getAllExecutables)();
            if (!first.includes("-") || executables.includes(first))
                return false;
            const [prefix] = first.split("-", 1);
            return executables.includes(prefix);
        }),
        getNewCommand: (0, index_js_2.sudoSupportFix)((cmd) => cmd.script.replace("-", " ")),
    },
];
//# sourceMappingURL=shellAndCoreutilsRules.js.map