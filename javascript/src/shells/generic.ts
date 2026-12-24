/** Base shell abstraction with POSIX command splitting and quoting. */

import { settings } from "../conf.js";
import { warn } from "../logs.js";
import { getRuntime } from "../platform/runtime.js";
import { memoize } from "../utils.js";

export interface ShellConfiguration {
  content: string;
  path: string;
  reload: string;
  canConfigureAutomatically: boolean;
}

/** Faithful shell-like splitter matching Python shlex basic/POSIX rules. */
export function shlexSplit(input: string): string[] {
  const tokens: string[] = [];
  let current = "";
  let inSingle = false;
  let inDouble = false;
  let hasToken = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i]!;
    if (inSingle) {
      if (ch === "'") {
        inSingle = false;
      } else {
        current += ch;
      }
      hasToken = true;
    } else if (inDouble) {
      if (ch === "\\") {
        const next = input[i + 1];
        if (next !== undefined && ['"', "\\", "$", "`", "\n"].includes(next)) {
          current += next;
          i++;
        } else {
          current += ch;
        }
      } else if (ch === '"') {
        inDouble = false;
      } else {
        current += ch;
      }
      hasToken = true;
    } else if (ch === "'") {
      inSingle = true;
      hasToken = true;
    } else if (ch === '"') {
      inDouble = true;
      hasToken = true;
    } else if (ch === "\\") {
      const next = input[i + 1];
      if (next !== undefined) {
        current += next;
        i++;
        hasToken = true;
      }
    } else if (/\s/.test(ch)) {
      if (hasToken) {
        tokens.push(current);
        current = "";
        hasToken = false;
      }
    } else {
      current += ch;
      hasToken = true;
    }
  }

  if (inSingle || inDouble) {
    throw new Error("No closing quotation");
  }
  if (hasToken) {
    tokens.push(current);
  }
  return tokens;
}

/** Faithful port of Python `shlex.quote`. */
export function shlexQuote(s: string): string {
  if (!s) return "''";
  if (/^[a-zA-Z0-9_@%+=:,./-]+$/.test(s)) return s;
  return `'${s.replace(/'/g, "'\"'\"'")}'`;
}

export class GenericShell {
  readonly friendlyName: string = "Generic Shell";

  getAliases(): Record<string, string> {
    return {};
  }

  protected expandAliases(commandScript: string): string {
    const aliases = this.getAliases();
    const binary = commandScript.split(" ")[0] ?? "";
    if (binary && binary in aliases) {
      return commandScript.replace(binary, aliases[binary]!);
    }
    return commandScript;
  }

  fromShell(commandScript: string): string {
    return this.expandAliases(commandScript);
  }

  toShell(commandScript: string): string {
    return commandScript;
  }

  appAlias(aliasName: string): string {
    return `alias ${aliasName}='eval "$(OOPS_ALIAS=${aliasName} PYTHONIOENCODING=utf-8 oops "$(fc -ln -1)")"'`;
  }

  instantModeAlias(aliasName: string): string {
    warn("Instant mode not supported by your shell");
    return this.appAlias(aliasName);
  }

  protected getHistoryFileName(): string {
    return "";
  }

  protected getHistoryLine(_commandScript: string): string {
    return "";
  }

  protected scriptFromHistory(line: string): string {
    return line;
  }

  readonly getHistory = memoize((): string[] => {
    const rt = getRuntime();
    if (rt.isBrowser) return [];
    const file = this.getHistoryFileName();
    if (!file || !rt.isFile(file)) return [];
    let lines = rt.readFile(file).split(/\r?\n/);
    if (settings.data.history_limit && settings.data.history_limit > 0) {
      lines = lines.slice(-settings.data.history_limit);
    }
    const out: string[] = [];
    for (const line of lines) {
      const prepared = this.scriptFromHistory(line).trim();
      if (prepared) out.push(prepared);
    }
    return out;
  });

  and_(...commands: string[]): string {
    return commands.join(" && ");
  }

  or_(...commands: string[]): string {
    return commands.join(" || ");
  }

  howToConfigure(): ShellConfiguration | null {
    return null;
  }

  splitCommand(command: string): string[] {
    try {
      return shlexSplit(command.replace(/\\ /g, "??")).map((s) => s.replace(/\?\?/g, "\\ "));
    } catch {
      return command.split(" ");
    }
  }

  quote(s: string): string {
    return shlexQuote(s);
  }

  putToHistory(_command: string): void {
    // Most shells manage history via the wrapper alias
  }

  getBuiltinCommands(): string[] {
    return [
      "alias", "bg", "bind", "break", "builtin", "case", "cd",
      "command", "compgen", "complete", "continue", "declare",
      "dirs", "disown", "echo", "enable", "eval", "exec", "exit",
      "export", "fc", "fg", "getopts", "hash", "help", "history",
      "if", "jobs", "kill", "let", "local", "logout", "popd",
      "printf", "pushd", "pwd", "read", "readonly", "return", "set",
      "shift", "shopt", "source", "suspend", "test", "times", "trap",
      "type", "typeset", "ulimit", "umask", "unalias", "unset",
      "until", "wait", "while",
    ];
  }

  protected getVersion(): string {
    return "";
  }

  info(): string {
    let version = "";
    try {
      version = this.getVersion();
    } catch (err) {
      warn(`Could not determine shell version: ${String(err)}`);
    }
    return `${this.friendlyName} ${version}`.trimEnd();
  }

  protected createShellConfiguration(
    content: string,
    configPath: string,
    reload: string,
  ): ShellConfiguration {
    const rt = getRuntime();
    const expanded = configPath.startsWith("~/")
      ? rt.joinPath(rt.homedir(), configPath.slice(2))
      : configPath;
    return {
      content,
      path: configPath,
      reload,
      canConfigureAutomatically: !rt.isBrowser && rt.exists(expanded),
    };
  }
}
