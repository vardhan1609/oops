/** Corrector engine: rule loading, deduplication, and sync/async matching. */

import { settings } from "./conf.js";
import { debug } from "./logs.js";
import { getRuntime } from "./platform/runtime.js";
import { BUNDLED_RULE_DEFINITIONS } from "./rules/index.js";
import { Command, CorrectedCommand, Rule, type RuleDefinition } from "./types.js";

let extraRules: RuleDefinition[] = [];

export function registerCustomRules(defs: RuleDefinition[]): void {
  extraRules = defs;
}

export function getRules(customDefs?: RuleDefinition[]): Rule[] {
  const defs = customDefs ?? [...BUNDLED_RULE_DEFINITIONS, ...extraRules];
  return defs
    .map((d) => new Rule(d))
    .filter((rule) => rule.isEnabled)
    .sort((a, b) => a.priority - b.priority);
}

export function organizeCommands(commands: Iterable<CorrectedCommand>): CorrectedCommand[] {
  const iter = commands[Symbol.iterator]();
  const first = iter.next();
  if (first.done) return [];

  const firstCommand = first.value;
  const restUnique = new Map<string, CorrectedCommand>();
  const restAll: CorrectedCommand[] = [];
  let cur = iter.next();
  while (!cur.done) {
    restAll.push(cur.value);
    cur = iter.next();
  }
  restAll.sort((a, b) => a.priority - b.priority);

  for (const cmd of restAll) {
    if (!cmd.equals(firstCommand)) {
      const key = cmd.dedupKey();
      if (!restUnique.has(key)) {
        restUnique.set(key, cmd);
      }
    }
  }
  const sortedRest = Array.from(restUnique.values()).sort((a, b) => a.priority - b.priority);
  const all = [firstCommand, ...sortedRest];
  debug(`Corrected commands: ${all.map((c) => c.toString()).join(", ")}`);
  return all;
}

export function getCorrectedCommands(command: Command, rules?: Rule[]): CorrectedCommand[] {
  const activeRules = (rules ?? getRules()).slice().sort((a, b) => a.priority - b.priority);
  const candidates: CorrectedCommand[] = [];
  for (const rule of activeRules) {
    if (rule.isMatch(command)) {
      candidates.push(...rule.getCorrectedCommands(command));
    }
  }
  return organizeCommands(candidates);
}

export async function getCorrectedCommandsAsync(
  command: Command,
  rules?: Rule[],
): Promise<CorrectedCommand[]> {
  const activeRules = (rules ?? getRules()).slice().sort((a, b) => a.priority - b.priority);
  const batches = await Promise.all(
    activeRules.map(async (rule) => {
      if (!(await rule.isMatchAsync(command))) return [];
      return rule.getCorrectedCommandsAsync(command);
    }),
  );
  return organizeCommands(batches.flat());
}

export class Corrector {
  constructor(private readonly customRules?: Rule[]) {}

  getRules(): Rule[] {
    return (this.customRules ?? getRules()).slice().sort((a, b) => a.priority - b.priority);
  }

  getCorrectedCommands(command: Command): CorrectedCommand[] {
    return getCorrectedCommands(command, this.getRules());
  }
}

export class AsyncCorrector {
  constructor(private readonly customRules?: Rule[]) {}

  getRules(): Rule[] {
    return (this.customRules ?? getRules()).slice().sort((a, b) => a.priority - b.priority);
  }

  async getCorrectedCommands(command: Command): Promise<CorrectedCommand[]> {
    return getCorrectedCommandsAsync(command, this.getRules());
  }
}

export function getAllExecutables(): string[] {
  const rt = getRuntime();
  if (rt.isBrowser) return [];
  const env = rt.getEnv();
  const activeAlias = env.OOPS_ALIAS || settings.data.alias || "oops";
  const blocked = new Set(["oops", activeAlias]);
  const excludedPrefixes = settings.data.excluded_search_path_prefixes ?? [];
  const pathEntries = (env.PATH ?? "").split(rt.pathSep).filter(Boolean);

  const bins: string[] = [];
  for (const dir of pathEntries) {
    if (excludedPrefixes.some((p) => dir.startsWith(p))) continue;
    for (const entry of rt.readDir(dir)) {
      if (!entry.isDir && !blocked.has(entry.name)) {
        bins.push(entry.name);
      }
    }
  }
  return bins;
}
