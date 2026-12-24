/** Shell detection and adapter registry. */
import { getRuntime } from "../platform/runtime.js";
import { BashShell } from "./bash.js";
import { FishShell } from "./fish.js";
import { GenericShell } from "./generic.js";
import { PowershellShell } from "./powershell.js";
import { TcshShell } from "./tcsh.js";
import { ZshShell } from "./zsh.js";
export const shells = {
    bash: BashShell,
    fish: FishShell,
    zsh: ZshShell,
    csh: TcshShell,
    tcsh: TcshShell,
    powershell: PowershellShell,
    pwsh: PowershellShell,
};
export function detectShell() {
    const rt = getRuntime();
    const env = rt.getEnv();
    const envShell = (env.OOPS_SHELL ?? "").toLowerCase();
    const Ctor = shells[envShell];
    if (Ctor)
        return new Ctor();
    return new GenericShell();
}
export let shell = detectShell();
export function setShell(nextShell) {
    shell = nextShell;
}
export { BashShell, FishShell, GenericShell, PowershellShell, TcshShell, ZshShell };
export { shlexQuote, shlexSplit } from "./generic.js";
//# sourceMappingURL=index.js.map