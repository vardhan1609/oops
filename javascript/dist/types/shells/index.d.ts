/** Shell detection and adapter registry. */
import { BashShell } from "./bash.js";
import { FishShell } from "./fish.js";
import { GenericShell } from "./generic.js";
import { PowershellShell } from "./powershell.js";
import { TcshShell } from "./tcsh.js";
import { ZshShell } from "./zsh.js";
export declare const shells: Record<string, new () => GenericShell>;
export declare function detectShell(): GenericShell;
export declare let shell: GenericShell;
export declare function setShell(nextShell: GenericShell): void;
export { BashShell, FishShell, GenericShell, PowershellShell, TcshShell, ZshShell };
export { shlexQuote, shlexSplit, type ShellConfiguration } from "./generic.js";
