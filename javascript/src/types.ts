/** Core domain models: Command, Rule, and CorrectedCommand. */

import { settings } from "./conf.js";
import { ALL_ENABLED, DEFAULT_PRIORITY } from "./constants.js";
import { EmptyCommandError } from "./errors.js";
import { debug, debugTime, ruleFailed, warn } from "./logs.js";
import { getOutput, getOutputAsync } from "./output_readers/index.js";
import { getRuntime } from "./platform/runtime.js";
import { shell } from "./shells/index.js";
import { formatRawScript, getAlias } from "./utils.js";

export type SideEffectFn = (oldCmd: Command, fixedScript: string) => void | Promise<void>;
export type MatchFn = (cmd: Command) => boolean | Promise<boolean>;
export type GetNewCommandFn = (
  cmd: Command,
) => string | string[] | null | Promise<string | string[] | null>;

export interface RuleDefinition {
  name: string;
  match: MatchFn;
  getNewCommand: GetNewCommandFn;
  enabledByDefault?: boolean | (() => boolean);
  sideEffect?: SideEffectFn | null;
  priority?: number;
  requiresOutput?: boolean;
}

export class Command {
  private cachedParts: string[] | null = null;

  constructor(
    public readonly script: string,
    public readonly output: string | null,
  ) {}

  get stdout(): string | null {
    warn("`stdout` is deprecated, please use `output` instead");
    return this.output;
  }

  get stderr(): string | null {
    warn("`stderr` is deprecated, please use `output` instead");
    return this.output;
  }

  get scriptParts(): string[] {
    if (this.cachedParts === null) {
      try {
        this.cachedParts = shell.splitCommand(this.script);
      } catch (err) {
        debug(`Can't split command script ${this.toString()} because: ${String(err)}`);
        this.cachedParts = [];
      }
    }
    return [...(this.cachedParts ?? [])];
  }

  equals(other: unknown): boolean {
    return (
      other instanceof Command &&
      this.script === other.script &&
      this.output === other.output
    );
  }

  toString(): string {
    return `Command(script=${this.script}, output=${this.output})`;
  }

  update(patch: { script?: string; output?: string | null }): Command {
    return new Command(
      patch.script !== undefined ? patch.script : this.script,
      patch.output !== undefined ? patch.output : this.output,
    );
  }

  static fromRawScript(rawScript: string[]): Command {
    const script = formatRawScript(rawScript);
    if (!script) {
      throw new EmptyCommandError();
    }
    const expanded = shell.fromShell(script);
    const output = getOutput(script, expanded);
    return new Command(expanded, output);
  }

  static async fromRawScriptAsync(rawScript: string[]): Promise<Command> {
    const script = formatRawScript(rawScript);
    if (!script) {
      throw new EmptyCommandError();
    }
    const expanded = shell.fromShell(script);
    const output = await getOutputAsync(script, expanded);
    return new Command(expanded, output);
  }
}

export class CorrectedCommand {
  constructor(
    public readonly script: string,
    public readonly sideEffect: SideEffectFn | null,
    public readonly priority: number,
  ) {}

  equals(other: unknown): boolean {
    return (
      other instanceof CorrectedCommand &&
      other.script === this.script &&
      other.sideEffect === this.sideEffect
    );
  }

  dedupKey(): string {
    // Pair script with sideEffect reference marker (null vs fn)
    return `${this.script}\0${this.sideEffect ? "fn" : "none"}`;
  }

  toString(): string {
    return `CorrectedCommand(script=${this.script}, sideEffect=${this.sideEffect ? "<fn>" : "null"}, priority=${this.priority})`;
  }

  getScript(): string {
    if (settings.data.repeat) {
      const debugFlag = settings.data.debug ? "--debug " : "";
      const repeatCmd = `${getAlias()} --repeat ${debugFlag}--force-command ${shell.quote(this.script)}`;
      return shell.or_(this.script, repeatCmd);
    }
    return this.script;
  }

  run(oldCmd: Command): void {
    if (this.sideEffect) {
      void this.sideEffect(oldCmd, this.script);
    }
    if (settings.data.alter_history) {
      shell.putToHistory(this.script);
    }
    const rt = getRuntime();
    debug(`PYTHONIOENCODING: ${rt.getEnv().PYTHONIOENCODING ?? "!!not-set!!"}`);
    rt.writeStdout(this.getScript());
  }

  async runAsync(oldCmd: Command): Promise<void> {
    if (this.sideEffect) {
      await this.sideEffect(oldCmd, this.script);
    }
    if (settings.data.alter_history) {
      shell.putToHistory(this.script);
    }
    const rt = getRuntime();
    debug(`PYTHONIOENCODING: ${rt.getEnv().PYTHONIOENCODING ?? "!!not-set!!"}`);
    rt.writeStdout(this.getScript());
  }
}

export class Rule {
  public readonly name: string;
  public readonly match: MatchFn;
  public readonly getNewCommand: GetNewCommandFn;
  private readonly enabledDefaultSpec: boolean | (() => boolean);
  public readonly sideEffect: SideEffectFn | null;
  public readonly priority: number;
  public readonly requiresOutput: boolean;

  constructor(def: RuleDefinition) {
    this.name = def.name;
    this.match = def.match;
    this.getNewCommand = def.getNewCommand;
    this.enabledDefaultSpec = def.enabledByDefault ?? true;
    this.sideEffect = def.sideEffect ?? null;
    this.priority = settings.data.priority[def.name] ?? def.priority ?? DEFAULT_PRIORITY;
    this.requiresOutput = def.requiresOutput ?? true;
  }

  get enabledByDefault(): boolean {
    return typeof this.enabledDefaultSpec === "function"
      ? this.enabledDefaultSpec()
      : this.enabledDefaultSpec;
  }

  get isEnabled(): boolean {
    const configured = settings.data.rules;
    const excluded = settings.data.exclude_rules;
    if (excluded.includes(this.name)) return false;
    return (
      configured.includes(this.name) ||
      (this.enabledByDefault && configured.includes(ALL_ENABLED))
    );
  }

  isMatch(command: Command): boolean {
    if (command.output === null && this.requiresOutput) {
      return false;
    }
    try {
      return debugTime(`Trying rule: ${this.name};`, () => Boolean(this.match(command)));
    } catch (err) {
      ruleFailed(this.name, err);
      return false;
    }
  }

  async isMatchAsync(command: Command): Promise<boolean> {
    if (command.output === null && this.requiresOutput) {
      return false;
    }
    try {
      const start = Date.now();
      const res = await this.match(command);
      debug(`Trying rule: ${this.name}; took: ${Date.now() - start}ms`);
      return Boolean(res);
    } catch (err) {
      ruleFailed(this.name, err);
      return false;
    }
  }

  private buildCorrected(raw: string | string[] | null): CorrectedCommand[] {
    if (raw === null || raw === undefined) return [];
    const list = Array.isArray(raw) ? raw : [raw];
    const out: CorrectedCommand[] = [];
    for (let idx = 0; idx < list.length; idx++) {
      const script = list[idx];
      if (script) {
        out.push(new CorrectedCommand(script, this.sideEffect, (idx + 1) * this.priority));
      }
    }
    return out;
  }

  getCorrectedCommands(command: Command): CorrectedCommand[] {
    const res = this.getNewCommand(command);
    if (res && typeof (res as Promise<unknown>).then === "function") {
      throw new Error(`Rule ${this.name} returned a Promise in sync mode; use getCorrectedCommandsAsync`);
    }
    return this.buildCorrected(res as string | string[] | null);
  }

  async getCorrectedCommandsAsync(command: Command): Promise<CorrectedCommand[]> {
    const res = await this.getNewCommand(command);
    return this.buildCorrected(res);
  }
}
