/** Runtime configuration manager supporting defaults, JSON/JS config, env vars, and CLI overrides. */

import {
  ALL_ENABLED,
  DEFAULT_RULES,
  ENV_TO_ATTR,
  GenConst,
  createDefaultSettings,
  type OopsSettingsData,
} from "./constants.js";
import { getRuntime } from "./platform/runtime.js";

function expandHome(filePath: string): string {
  if (filePath === "~") return getRuntime().homedir();
  if (filePath.startsWith("~/") || filePath.startsWith("~\\")) {
    return getRuntime().joinPath(getRuntime().homedir(), filePath.slice(2));
  }
  return filePath;
}

function expandRulesList(values: unknown[]): Array<string | GenConst> {
  const result: Array<string | GenConst> = [];
  for (const item of values) {
    if (item === "DEFAULT_RULES") {
      result.push(...DEFAULT_RULES);
    } else if (typeof item === "string" || item instanceof GenConst) {
      result.push(item);
    }
  }
  return result;
}

export interface CliArgOverrides {
  yes?: boolean;
  debug?: boolean;
  repeat?: boolean;
}

export class Settings {
  data: OopsSettingsData = createDefaultSettings();
  userDir = "";

  reset(): void {
    this.data = createDefaultSettings();
    this.userDir = "";
  }

  init(args?: CliArgOverrides): this {
    this.data = createDefaultSettings();
    const rt = getRuntime();
    if (!rt.isBrowser) {
      this.setupUserDir();
      this.initSettingsFile();
      try {
        Object.assign(this.data, this.settingsFromFile());
      } catch {
        // Ignore invalid user file safely
      }
    }

    try {
      Object.assign(this.data, this.settingsFromEnv());
    } catch {
      // Ignore invalid env overrides
    }

    if (args) {
      Object.assign(this.data, this.settingsFromArgs(args));
    }
    return this;
  }

  getUserDirPath(): string {
    const rt = getRuntime();
    const env = rt.getEnv();
    if (env.OOPS_CONFIG_DIR) {
      return expandHome(env.OOPS_CONFIG_DIR);
    }
    const xdgConfigHome = env.XDG_CONFIG_HOME ?? "~/.config";
    return rt.joinPath(expandHome(xdgConfigHome), "oops");
  }

  private setupUserDir(): void {
    const rt = getRuntime();
    const userDir = this.getUserDirPath();
    const rulesDir = rt.joinPath(userDir, "rules");
    if (!rt.isDir(rulesDir)) {
      rt.mkdirp(rulesDir);
    }
    this.userDir = userDir;
  }

  private initSettingsFile(): void {
    const rt = getRuntime();
    const jsonPath = rt.joinPath(this.userDir, "settings.json");
    if (rt.isFile(jsonPath)) return;
    const payload = {
      alias: "oops",
      rules: ["DEFAULT_RULES"],
      exclude_rules: [],
      require_confirmation: true,
      wait_command: 3,
      wait_slow_command: 15,
      no_colors: false,
      debug: false,
      alter_history: true,
      num_close_matches: 3,
    };
    rt.writeFile(jsonPath, JSON.stringify(payload, null, 2) + "\n");
  }

  private settingsFromFile(): Partial<OopsSettingsData> {
    const rt = getRuntime();
    const jsonPath = rt.joinPath(this.userDir, "settings.json");
    if (!rt.isFile(jsonPath)) return {};
    const parsed = JSON.parse(rt.readFile(jsonPath)) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return {};

    const out: Partial<OopsSettingsData> = {};
    const defaults = createDefaultSettings();
    const allowed = new Set([...Object.keys(defaults), "fixlinecmd", "fixcolcmd"]);
    for (const [k, v] of Object.entries(parsed)) {
      if (!allowed.has(k)) continue;
      if (k === "rules" && Array.isArray(v)) {
        out.rules = expandRulesList(v);
      } else {
        (out as Record<string, unknown>)[k] = v;
      }
    }
    return out;
  }

  private rulesFromEnv(val: string): Array<string | GenConst> {
    const parts = val.split(":").filter(Boolean);
    if (parts.includes("DEFAULT_RULES")) {
      return [...DEFAULT_RULES, ...parts.filter((r) => r !== "DEFAULT_RULES")];
    }
    return parts;
  }

  private priorityFromEnv(val: string): Record<string, number> {
    const out: Record<string, number> = {};
    for (const part of val.split(":")) {
      const idx = part.indexOf("=");
      if (idx === -1) continue;
      const rule = part.slice(0, idx);
      const num = Number.parseInt(part.slice(idx + 1), 10);
      if (!Number.isNaN(num)) {
        out[rule] = num;
      }
    }
    return out;
  }

  private valFromEnv(envVal: string, attr: keyof OopsSettingsData): unknown {
    if (attr === "rules" || attr === "exclude_rules") {
      return this.rulesFromEnv(envVal);
    }
    if (attr === "priority") {
      return this.priorityFromEnv(envVal);
    }
    if (
      attr === "wait_command" ||
      attr === "history_limit" ||
      attr === "wait_slow_command" ||
      attr === "num_close_matches"
    ) {
      const n = Number.parseInt(envVal, 10);
      if (Number.isNaN(n)) throw new Error(`Invalid integer for ${String(attr)}: ${envVal}`);
      return n;
    }
    if (
      attr === "require_confirmation" ||
      attr === "no_colors" ||
      attr === "debug" ||
      attr === "alter_history" ||
      attr === "instant_mode"
    ) {
      return envVal.toLowerCase() === "true";
    }
    if (attr === "slow_commands" || attr === "excluded_search_path_prefixes") {
      return envVal ? envVal.split(":").filter(Boolean) : [];
    }
    return envVal;
  }

  private settingsFromEnv(): Partial<OopsSettingsData> {
    const env = getRuntime().getEnv();
    const out: Partial<OopsSettingsData> = {};
    for (const [envName, attr] of Object.entries(ENV_TO_ATTR)) {
      const raw = env[envName];
      if (raw !== undefined) {
        (out as Record<string, unknown>)[attr] = this.valFromEnv(raw, attr);
      }
    }
    return out;
  }

  private settingsFromArgs(args: CliArgOverrides): Partial<OopsSettingsData> {
    const out: Partial<OopsSettingsData> = {};
    if (args.yes) out.require_confirmation = false;
    if (args.debug) out.debug = true;
    if (args.repeat) out.repeat = true;
    return out;
  }
}

export const settings = new Settings();
export { ALL_ENABLED, DEFAULT_RULES };
