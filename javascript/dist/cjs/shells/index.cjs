"use strict";
/** Shell detection and adapter registry. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.shlexSplit = exports.shlexQuote = exports.ZshShell = exports.TcshShell = exports.PowershellShell = exports.GenericShell = exports.FishShell = exports.BashShell = exports.shell = exports.shells = void 0;
exports.detectShell = detectShell;
exports.setShell = setShell;
const runtime_js_1 = require("../platform/runtime.cjs");
const bash_js_1 = require("./bash.cjs");
Object.defineProperty(exports, "BashShell", { enumerable: true, get: function () { return bash_js_1.BashShell; } });
const fish_js_1 = require("./fish.cjs");
Object.defineProperty(exports, "FishShell", { enumerable: true, get: function () { return fish_js_1.FishShell; } });
const generic_js_1 = require("./generic.cjs");
Object.defineProperty(exports, "GenericShell", { enumerable: true, get: function () { return generic_js_1.GenericShell; } });
const powershell_js_1 = require("./powershell.cjs");
Object.defineProperty(exports, "PowershellShell", { enumerable: true, get: function () { return powershell_js_1.PowershellShell; } });
const tcsh_js_1 = require("./tcsh.cjs");
Object.defineProperty(exports, "TcshShell", { enumerable: true, get: function () { return tcsh_js_1.TcshShell; } });
const zsh_js_1 = require("./zsh.cjs");
Object.defineProperty(exports, "ZshShell", { enumerable: true, get: function () { return zsh_js_1.ZshShell; } });
exports.shells = {
    bash: bash_js_1.BashShell,
    fish: fish_js_1.FishShell,
    zsh: zsh_js_1.ZshShell,
    csh: tcsh_js_1.TcshShell,
    tcsh: tcsh_js_1.TcshShell,
    powershell: powershell_js_1.PowershellShell,
    pwsh: powershell_js_1.PowershellShell,
};
function detectShell() {
    const rt = (0, runtime_js_1.getRuntime)();
    const env = rt.getEnv();
    const envShell = (env.OOPS_SHELL ?? "").toLowerCase();
    const Ctor = exports.shells[envShell];
    if (Ctor)
        return new Ctor();
    return new generic_js_1.GenericShell();
}
exports.shell = detectShell();
function setShell(nextShell) {
    exports.shell = nextShell;
}
var generic_js_2 = require("./generic.cjs");
Object.defineProperty(exports, "shlexQuote", { enumerable: true, get: function () { return generic_js_2.shlexQuote; } });
Object.defineProperty(exports, "shlexSplit", { enumerable: true, get: function () { return generic_js_2.shlexSplit; } });
//# sourceMappingURL=index.js.map