/** ANSI-colored stderr logging and user setup messages. */

import { settings } from "./conf.js";
import { USER_COMMAND_MARK } from "./constants.js";
import { getRuntime } from "./platform/runtime.js";

const ANSI = {
  RESET: "\x1b[0m",
  BRIGHT: "\x1b[1m",
  RED: "\x1b[31m",
  GREEN: "\x1b[32m",
  BLUE: "\x1b[34m",
  WHITE: "\x1b[37m",
  BG_RED: "\x1b[41m",
};

export function color(code: string): string {
  return settings.data.no_colors ? "" : code;
}

export function warn(title: string): void {
  const c = color(ANSI.BG_RED + ANSI.WHITE + ANSI.BRIGHT);
  const r = color(ANSI.RESET);
  getRuntime().writeStderr(`${c}[WARN] ${title}${r}\n`);
}

export function exception(title: string, err: unknown): void {
  const c = color(ANSI.BG_RED + ANSI.WHITE + ANSI.BRIGHT);
  const r = color(ANSI.RESET);
  const trace = err instanceof Error ? err.stack ?? err.message : String(err);
  getRuntime().writeStderr(`${c}[WARN] ${title}:${r}\n${trace}\n${c}----------------------------${r}\n\n`);
}

export function ruleFailed(ruleName: string, err: unknown): void {
  exception(`Rule ${ruleName}`, err);
}

export function failed(msg: string): void {
  getRuntime().writeStderr(`${color(ANSI.RED)}${msg}${color(ANSI.RESET)}\n`);
}

export function showCorrectedCommand(cmd: { script: string; sideEffect?: unknown }): void {
  const sideEffect = cmd.sideEffect ? " (+side effect)" : "";
  getRuntime().writeStderr(
    `${USER_COMMAND_MARK}${color(ANSI.BRIGHT)}${cmd.script}${color(ANSI.RESET)}${sideEffect}\n`,
  );
}

export function confirmText(cmd: { script: string; sideEffect?: unknown }): void {
  const sideEffect = cmd.sideEffect ? " (+side effect)" : "";
  const r = color(ANSI.RESET);
  const blue = color(ANSI.BLUE);
  getRuntime().writeStderr(
    `${USER_COMMAND_MARK}\x1b[1K\r${color(ANSI.BRIGHT)}${cmd.script}${r}${sideEffect} ` +
      `[${color(ANSI.GREEN)}enter${r}/${blue}↑${r}/${blue}↓${r}/${color(ANSI.RED)}ctrl+c${r}]`,
  );
}

export function debug(msg: string): void {
  if (settings.data.debug) {
    getRuntime().writeStderr(
      `${color(ANSI.BLUE)}${color(ANSI.BRIGHT)}DEBUG:${color(ANSI.RESET)} ${msg}\n`,
    );
  }
}

export function debugTime<T>(msg: string, fn: () => T): T {
  const start = Date.now();
  try {
    return fn();
  } finally {
    debug(`${msg} took: ${Date.now() - start}ms`);
  }
}

export function howToConfigureAlias(
  details: { content: string; path: string; reload: string; canConfigureAutomatically: boolean } | null,
  aliasName = "oops",
): void {
  const b = color(ANSI.BRIGHT);
  const r = color(ANSI.RESET);
  const rt = getRuntime();
  rt.writeStdout(`Seems like ${b}${aliasName}${r} alias isn't configured!\n`);
  if (details) {
    rt.writeStdout(
      `Please put ${b}${details.content}${r} in your ${b}${details.path}${r} and apply changes with ${b}${details.reload}${r} or restart your shell.\n`,
    );
    if (details.canConfigureAutomatically) {
      rt.writeStdout(
        `Or run ${b}${aliasName}${r} a second time to configure it automatically.\n`,
      );
    }
  }
  rt.writeStdout("More details - https://github.com/vardhan1609/oops#manual-installation\n");
}

export function alreadyConfigured(details: { reload: string }, aliasName = "oops"): void {
  const b = color(ANSI.BRIGHT);
  const r = color(ANSI.RESET);
  getRuntime().writeStdout(
    `Seems like ${b}${aliasName}${r} alias is already configured!\nFor applying changes run ${b}${details.reload}${r} or restart your shell.\n`,
  );
}

export function configuredSuccessfully(details: { reload: string }, aliasName = "oops"): void {
  const b = color(ANSI.BRIGHT);
  const r = color(ANSI.RESET);
  getRuntime().writeStdout(
    `${b}${aliasName}${r} alias configured successfully!\nFor applying changes run ${b}${details.reload}${r} or restart your shell.\n`,
  );
}

export function version(appVersion: string, nodeVersion: string, shellInfo: string): void {
  getRuntime().writeStderr(`oops ${appVersion} using Node.js ${nodeVersion} and ${shellInfo}\n`);
}
