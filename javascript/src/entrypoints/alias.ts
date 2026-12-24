/** Shell alias emission entrypoint. */

import { settings } from "../conf.js";
import { warn } from "../logs.js";
import type { ParsedArgs } from "../parser.js";
import { shell } from "../shells/index.js";
import { which } from "../utils.js";

export function getAliasScript(knownArgs: ParsedArgs): string {
  const aliasName = knownArgs.alias ?? "oops";
  if (knownArgs.enableExperimentalInstantMode) {
    if (!which("script")) {
      warn("Instant mode requires `script` app");
    } else {
      return shell.instantModeAlias(aliasName);
    }
  }
  return shell.appAlias(aliasName);
}

export function printAlias(knownArgs: ParsedArgs): string {
  settings.init(knownArgs);
  const script = getAliasScript(knownArgs);
  console.log(script);
  return script;
}
