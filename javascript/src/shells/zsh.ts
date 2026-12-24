/** Zsh shell adapter. */

import { settings } from "../conf.js";
import { ARGUMENT_PLACEHOLDER, USER_COMMAND_MARK } from "../constants.js";
import { getRuntime } from "../platform/runtime.js";
import { memoize } from "../utils.js";
import { GenericShell, type ShellConfiguration } from "./generic.js";

function uuidHex(): string {
  const fn = globalThis.crypto?.randomUUID?.bind(globalThis.crypto);
  return fn ? fn().replace(/-/g, "") : Math.random().toString(16).slice(2) + Date.now().toString(16);
}

export class ZshShell extends GenericShell {
  override readonly friendlyName = "ZSH";

  override appAlias(aliasName: string): string {
    const alterHistory = settings.data.alter_history
      ? 'test -n "$OOPS_CMD" && print -s $OOPS_CMD'
      : "";
    return `
            ${aliasName} () {
                OOPS_PYTHONIOENCODING=$PYTHONIOENCODING;
                export OOPS_SHELL=zsh;
                export OOPS_ALIAS=${aliasName};
                OOPS_SHELL_ALIASES=$(alias);
                export OOPS_SHELL_ALIASES;
                OOPS_HISTORY="$(fc -ln -10)";
                export OOPS_HISTORY;
                export PYTHONIOENCODING=utf-8;
                OOPS_CMD=$(
                    oops ${ARGUMENT_PLACEHOLDER} $@
                ) && eval $OOPS_CMD;
                unset OOPS_HISTORY;
                export PYTHONIOENCODING=$OOPS_PYTHONIOENCODING;
                ${alterHistory}
            }
        `;
  }

  override instantModeAlias(aliasName: string): string {
    const rt = getRuntime();
    const env = rt.getEnv();
    const instant = (env.OOPS_INSTANT_MODE ?? "").toLowerCase();
    if (instant === "true") {
      const mark = "%{" + USER_COMMAND_MARK + "\b".repeat(USER_COMMAND_MARK.length) + "%}";
      return `
                export PS1="${mark}$PS1";
                ${this.appAlias(aliasName)}
            `;
    }
    const logPath = rt.joinPath(rt.tmpdir(), `oops-script-log-${uuidHex()}`);
    return `
            export OOPS_INSTANT_MODE=True;
            export OOPS_OUTPUT_LOG=${logPath};
            oops --shell-logger ${logPath};
            rm -f ${logPath};
            exit
        `;
  }

  private parseAlias(aliasLine: string): [string, string] {
    const eqIdx = aliasLine.indexOf("=");
    const name = aliasLine.slice(0, eqIdx);
    let value = aliasLine.slice(eqIdx + 1);
    if (
      value.length >= 2 &&
      ((value[0] === '"' && value.at(-1) === '"') || (value[0] === "'" && value.at(-1) === "'"))
    ) {
      value = value.slice(1, -1);
    }
    return [name, value];
  }

  override readonly getAliases = memoize((): Record<string, string> => {
    const env = getRuntime().getEnv();
    const raw = env.OOPS_SHELL_ALIASES ?? "";
    const out: Record<string, string> = {};
    for (const line of raw.split("\n")) {
      if (line && line.includes("=")) {
        const [k, v] = this.parseAlias(line);
        out[k] = v;
      }
    }
    return out;
  });

  protected override getHistoryFileName(): string {
    const rt = getRuntime();
    return rt.getEnv().HISTFILE ?? rt.joinPath(rt.homedir(), ".zsh_history");
  }

  protected override getHistoryLine(commandScript: string): string {
    return `: ${Math.floor(Date.now() / 1000)}:0;${commandScript}\n`;
  }

  protected override scriptFromHistory(line: string): string {
    const idx = line.indexOf(";");
    return idx >= 0 ? line.slice(idx + 1) : "";
  }

  override howToConfigure(): ShellConfiguration {
    return this.createShellConfiguration("eval $(oops --alias)", "~/.zshrc", "source ~/.zshrc");
  }

  protected override getVersion(): string {
    return getRuntime().execSync("zsh", ["-c", "echo $ZSH_VERSION"]).stdout.trim();
  }
}
