/** Tcsh / Csh shell adapter. */

import { getRuntime } from "../platform/runtime.js";
import { memoize } from "../utils.js";
import { GenericShell, type ShellConfiguration } from "./generic.js";

export class TcshShell extends GenericShell {
  override readonly friendlyName = "Tcsh";

  override appAlias(aliasName: string): string {
    return (
      `alias ${aliasName} 'setenv OOPS_SHELL tcsh && setenv OOPS_ALIAS ${aliasName} && ` +
      "set oops_cmd=`history -h 2 | head -n 1` && eval `oops ${oops_cmd}`'"
    );
  }

  private parseAlias(aliasLine: string): [string, string] {
    const idx = aliasLine.indexOf("\t");
    return [aliasLine.slice(0, idx), aliasLine.slice(idx + 1)];
  }

  override readonly getAliases = memoize((): Record<string, string> => {
    const out = getRuntime().execSync("tcsh", ["-ic", "alias"]).stdout;
    const aliases: Record<string, string> = {};
    for (const line of out.split("\n")) {
      if (line && line.includes("\t")) {
        const [k, v] = this.parseAlias(line);
        aliases[k] = v;
      }
    }
    return aliases;
  });

  protected override getHistoryFileName(): string {
    const rt = getRuntime();
    return rt.getEnv().HISTFILE ?? rt.joinPath(rt.homedir(), ".history");
  }

  protected override getHistoryLine(commandScript: string): string {
    return `#+${Math.floor(Date.now() / 1000)}\n${commandScript}\n`;
  }

  override howToConfigure(): ShellConfiguration {
    return this.createShellConfiguration("eval `oops --alias`", "~/.tcshrc", "tcsh");
  }

  protected override getVersion(): string {
    const parts = getRuntime().execSync("tcsh", ["--version"]).stdout.trim().split(/\s+/);
    return parts[1] ?? "";
  }
}
