import { afterEach, beforeEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  BUNDLED_RULE_DEFINITIONS,
  BrowserRuntimeAdapter,
  Command,
  Rule,
  cacheConfig,
  memoizeConfig,
  setRuntime,
  setShell,
  settings,
} from "../src/index.js";
import type { ExecResult } from "../src/platform/runtime.js";
import { GenericShell } from "../src/shells/generic.js";

interface ParityCase {
  rule: string;
  script: string;
  output: string;
  dirs?: string[];
  files?: Record<string, string>;
  tarEntries?: string[];
  zipEntries?: string[];
  env?: Record<string, string>;
  executables?: string[];
  subprocess?: Record<string, string>;
  history?: string[];
  historyContainsHomePath?: string;
  historyContainsTempPath?: string;
  aptPackages?: Record<string, string>;
  npmScripts?: string[];
  pkgfile?: Record<string, string[]>;
  forceNonExecutable?: boolean;
  expected?: string[];
  expectedAnyOf?: string[];
  expectedPrefix?: string;
  expectedSuffix?: string;
  expectedContains?: string;
  nonMatch?: Array<{ script: string; output: string }>;
}

const parityPath = path.resolve(__dirname, "..", "..", "tests", "parity", "parity_fixtures.json");
const parityData = JSON.parse(fs.readFileSync(parityPath, "utf8")) as { cases: ParityCase[] };
const rulesByName = new Map(BUNDLED_RULE_DEFINITIONS.map((def) => [def.name, def]));

class VirtualParityRuntime extends BrowserRuntimeAdapter {
  override readonly isBrowser = false;
  private readonly dirSet = new Set<string>(["/work", "/work/home", "/mock/bin"]);
  private readonly fileMap = new Map<string, string>();
  private readonly exeSet: Set<string>;
  private readonly envStore: Record<string, string | undefined>;
  private readonly testCase: ParityCase;

  constructor(testCase: ParityCase) {
    const mergedEnv: Record<string, string | undefined> = {
      HOME: "/work/home",
      PATH: "/mock/bin",
      LANG: "C",
      ...(testCase.env ?? {}),
    };
    super(mergedEnv);
    this.testCase = testCase;
    this.envStore = mergedEnv;
    this.exeSet = new Set(testCase.executables ?? []);
    if (testCase.historyContainsHomePath || testCase.historyContainsTempPath) {
      this.exeSet.add("cat");
    }

    for (const d of testCase.dirs ?? []) {
      this.addDir(this.resolvePath("/work", d));
    }
    for (const [k, v] of Object.entries(testCase.files ?? {})) {
      const full = this.resolvePath("/work", k);
      this.addDir(this.dirname(full));
      this.fileMap.set(full, v);
    }
  }

  private addDir(p: string): void {
    let cur = this.resolvePath(p);
    while (cur && cur !== "/") {
      this.dirSet.add(cur);
      const parent = this.dirname(cur);
      if (parent === cur) break;
      cur = parent;
    }
  }

  override getEnv(): Record<string, string | undefined> {
    return this.envStore;
  }

  override cwd(): string {
    return "/work";
  }

  override homedir(): string {
    return "/work/home";
  }

  private normalizeTarget(p: string): string {
    if (p.startsWith("~/")) return this.resolvePath("/work/home", p.slice(2));
    return p.startsWith("/") ? this.resolvePath(p) : this.resolvePath("/work", p);
  }

  override exists(p: string): boolean {
    const n = this.normalizeTarget(p);
    return this.fileMap.has(n) || this.dirSet.has(n);
  }

  override isFile(p: string): boolean {
    return this.fileMap.has(this.normalizeTarget(p));
  }

  override isDir(p: string): boolean {
    return this.dirSet.has(this.normalizeTarget(p));
  }

  override isExecutable(): boolean {
    return !this.testCase.forceNonExecutable;
  }

  override readFile(p: string): string {
    return this.fileMap.get(this.normalizeTarget(p)) ?? "";
  }

  override writeFile(p: string, content: string): void {
    const n = this.normalizeTarget(p);
    this.addDir(this.dirname(n));
    this.fileMap.set(n, content);
  }

  override readDir(dirPath: string): Array<{ name: string; isDir: boolean }> {
    const norm = this.normalizeTarget(dirPath);
    if (norm === "/mock/bin") {
      return Array.from(this.exeSet).map((name) => ({ name, isDir: false }));
    }
    const prefix = norm === "/" ? "/" : `${norm}/`;
    const seen = new Map<string, boolean>();
    for (const d of this.dirSet) {
      if (d.startsWith(prefix)) {
        const rel = d.slice(prefix.length);
        if (rel && !rel.includes("/")) seen.set(rel, true);
      }
    }
    for (const f of this.fileMap.keys()) {
      if (f.startsWith(prefix)) {
        const rel = f.slice(prefix.length);
        if (rel && !rel.includes("/")) seen.set(rel, false);
      }
    }
    return Array.from(seen.entries()).map(([name, isDir]) => ({ name, isDir }));
  }

  override which(program: string): string | null {
    return this.exeSet.has(program) ? `/mock/bin/${program}` : null;
  }

  override execSync(command: string, args: string[]): ExecResult {
    if (command === "brew" && args[0] === "--prefix") {
      return { status: 1, stdout: "", stderr: "" };
    }
    if (command === "python3" && args[0] === "-c" && args[1]?.includes("CommandNotFound")) {
      const exe = args[2] ?? "";
      return { status: 0, stdout: this.testCase.aptPackages?.[exe] ?? "", stderr: "" };
    }
    if (command === "npm" && args[0] === "run-script" && this.testCase.npmScripts) {
      const list = this.testCase.npmScripts.map((s) => `  ${s}`).join("\n");
      return { status: 0, stdout: `available via \`npm run-script\`:\n${list}\n`, stderr: "" };
    }
    if (command === "pkgfile" && args[0] === "-b" && args[1] === "-v" && this.testCase.pkgfile) {
      const target = args[2] ?? "";
      const pkgs = this.testCase.pkgfile[target] ?? [];
      return { status: pkgs.length > 0 ? 0 : 1, stdout: pkgs.join("\n"), stderr: "" };
    }
    const joined = [command, ...args].join(" ");
    const out = this.testCase.subprocess?.[joined] ?? "";
    return { status: out ? 0 : 1, stdout: out, stderr: "" };
  }

  override listTarEntries(): string[] {
    return this.testCase.tarEntries ?? [];
  }

  override listZipEntries(): string[] {
    return this.testCase.zipEntries ?? [];
  }
}

describe("Cross-language rule parity suite (all 178 bundled rules)", () => {
  beforeEach(() => {
    settings.reset();
    memoizeConfig.disabled = true;
    cacheConfig.disabled = true;
  });

  afterEach(() => {
    memoizeConfig.disabled = false;
    cacheConfig.disabled = false;
  });

  it("contains all 178 bundled rules matching shared parity fixtures", () => {
    expect(BUNDLED_RULE_DEFINITIONS.length).toBe(178);
    const fixtureNames = new Set(parityData.cases.map((c) => c.rule));
    expect(new Set(rulesByName.keys())).toEqual(fixtureNames);
  });

  it.each(parityData.cases)("$rule parity & boundary verification", (testCase) => {
    const def = rulesByName.get(testCase.rule);
    expect(def).toBeDefined();

    const vRuntime = new VirtualParityRuntime(testCase);
    setRuntime(vRuntime);

    const historyLines = testCase.historyContainsHomePath
      ? [`cat ${testCase.historyContainsHomePath}`]
      : testCase.historyContainsTempPath
        ? [`cat /work/${testCase.historyContainsTempPath}`]
        : (testCase.history ?? []);

    const vShell = new GenericShell();
    vShell.getHistory = () => historyLines;
    setShell(vShell);

    const rule = new Rule(def!);
    const cmd = new Command(testCase.script, testCase.output);
    expect(rule.isMatch(cmd), `Expected rule ${testCase.rule} to match`).toBe(true);

    const results = rule.getCorrectedCommands(cmd).map((c) => c.script);
    expect(results.length).toBeGreaterThanOrEqual(1);

    if (testCase.expected) {
      expect(results).toEqual(testCase.expected);
    } else if (testCase.expectedAnyOf) {
      expect(testCase.expectedAnyOf).toContain(results[0]);
    } else if (testCase.expectedPrefix) {
      expect(results[0]!.startsWith(testCase.expectedPrefix)).toBe(true);
      if (testCase.expectedSuffix) {
        expect(results[0]!.endsWith(testCase.expectedSuffix)).toBe(true);
      }
    } else if (testCase.expectedContains) {
      expect(results[0]).toContain(testCase.expectedContains);
    }

    if (rule.requiresOutput) {
      expect(rule.isMatch(new Command(testCase.script, null))).toBe(false);
    }
    expect(typeof rule.isMatch(new Command("", ""))).toBe("boolean");

    for (const neg of testCase.nonMatch ?? []) {
      expect(
        rule.isMatch(new Command(neg.script, neg.output)),
        `${testCase.rule} unexpectedly matched ${JSON.stringify(neg)}`,
      ).toBe(false);
    }
  });
});
