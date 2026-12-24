import { describe, expect, it, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  ALL_ENABLED,
  AsyncCorrector,
  BrowserRuntimeAdapter,
  BUNDLED_RULE_NAMES,
  Cache,
  Command,
  CorrectedCommand,
  Corrector,
  DEFAULT_ALIAS,
  DEFAULT_PRIORITY,
  EmptyCommandError,
  GenericShell,
  NoRuleMatchedError,
  NodeRuntimeAdapter,
  OopsError,
  Parser,
  Rule,
  SequenceMatcher,
  Settings,
  ShellError,
  cacheConfig,
  difflibCloseMatches,
  getAlias,
  getCloseMatches,
  getClosest,
  getCorrectedCommands,
  getCorrectedCommandsAsync,
  memoize,
  memoizeConfig,
  organizeCommands,
  replaceArgument,
  replaceCommand,
  setRuntime,
  setShell,
  detectShell,
  settings,
} from "../src/index.js";

describe("Core domain models and utilities", () => {
  beforeEach(() => {
    setRuntime(new NodeRuntimeAdapter());
    setShell(detectShell());
    settings.reset();
    memoizeConfig.disabled = true;
    cacheConfig.disabled = true;
  });

  afterEach(() => {
    setRuntime(new NodeRuntimeAdapter());
    setShell(detectShell());
    settings.reset();
    memoizeConfig.disabled = false;
    cacheConfig.disabled = false;
  });

  it("exposes structured error hierarchy", () => {
    const e1 = new EmptyCommandError();
    const e2 = new NoRuleMatchedError();
    const e3 = new ShellError("bad flag");
    expect(e1).toBeInstanceOf(OopsError);
    expect(e1).toBeInstanceOf(Error);
    expect(e2).toBeInstanceOf(OopsError);
    expect(e3).toBeInstanceOf(OopsError);
    expect(e1.name).toBe("EmptyCommandError");
  });

  it("handles Command immutability, scriptParts copy, and fromRawScript boundaries", () => {
    const cmd = new Command("git status -s", "clean");
    const parts = cmd.scriptParts;
    expect(parts).toEqual(["git", "status", "-s"]);
    parts.push("MUTATED");
    expect(cmd.scriptParts).toEqual(["git", "status", "-s"]);

    const updated = cmd.update({ script: "git log" });
    expect(cmd.script).toBe("git status -s");
    expect(updated.script).toBe("git log");
    expect(updated.output).toBe("clean");
    expect(cmd.equals(new Command("git status -s", "clean"))).toBe(true);
    expect(() => Command.fromRawScript([])).toThrow(EmptyCommandError);
    expect(() => Command.fromRawScript(["   "])).toThrow(EmptyCommandError);
  });

  it("supports Command.fromRawScriptAsync", async () => {
    await expect(Command.fromRawScriptAsync([])).rejects.toThrow(EmptyCommandError);
  });

  it("enforces Rule requiresOutput, exception safety, and priority/enabled matrix", () => {
    const brokenRule = new Rule({
      name: "broken_rule",
      match: () => {
        throw new Error("boom");
      },
      getNewCommand: () => "ok",
    });
    expect(brokenRule.isMatch(new Command("ls", "out"))).toBe(false);
    expect(brokenRule.isMatch(new Command("ls", null))).toBe(false);

    const optRule = new Rule({
      name: "no_out_needed",
      requiresOutput: false,
      priority: 250,
      match: (c) => c.script === "sl",
      getNewCommand: () => ["ls", "", "ls -la"],
    });
    expect(optRule.isMatch(new Command("sl", null))).toBe(true);
    const fixes = optRule.getCorrectedCommands(new Command("sl", null));
    expect(fixes.map((f) => [f.script, f.priority])).toEqual([
      ["ls", 250],
      ["ls -la", 750],
    ]);

    settings.data.exclude_rules = ["no_out_needed"];
    expect(optRule.isEnabled).toBe(false);
    settings.data.exclude_rules = [];
    settings.data.rules = ["other_only"];
    expect(optRule.isEnabled).toBe(false);
    settings.data.rules = [ALL_ENABLED];
    expect(optRule.isEnabled).toBe(true);
  });

  it("deduplicates and orders CorrectedCommand independent of priority", () => {
    const a = new CorrectedCommand("git status", null, 100);
    const b = new CorrectedCommand("git status", null, 500);
    const c = new CorrectedCommand("git branch", null, 200);
    expect(a.equals(b)).toBe(true);
    const organized = organizeCommands([a, b, c]);
    expect(organized.map((x) => x.script)).toEqual(["git status", "git branch"]);
  });

  it("achieves exact sync and async Corrector parity", async () => {
    memoizeConfig.disabled = false;
    setRuntime(new BrowserRuntimeAdapter());
    setShell(new GenericShell());
    const cmd = new Command(
      "git brnch",
      "git: 'brnch' is not a git command. See 'git --help'.\n\nThe most similar command is\n\tbranch",
    );
    const syncRes = new Corrector().getCorrectedCommands(cmd);
    const asyncRes = await new AsyncCorrector().getCorrectedCommands(cmd);
    expect(syncRes[0]?.script).toBe("git branch");
    expect(asyncRes.map((x) => x.script)).toEqual(syncRes.map((x) => x.script));

    const directSync = getCorrectedCommands(new Command("sl", "command not found"));
    const directAsync = await getCorrectedCommandsAsync(new Command("sl", "command not found"));
    expect(directSync[0]?.script).toBe("ls");
    expect(directAsync[0]?.script).toBe("ls");
  });

  it("parses CLI arguments, placeholders, aliases, and rejects conflicting --yes/--repeat", () => {
    const parser = new Parser();
    expect(DEFAULT_ALIAS).toBe("oops");
    expect(getAlias()).toBe("oops");

    const aliasDefault = parser.parse(["oops", "--alias"]);
    expect(aliasDefault.alias).toBe("oops");

    const aliasCustom = parser.parse(["oops", "--alias", "fixit"]);
    expect(aliasCustom.alias).toBe("fixit");

    const placeholder = parser.parse([
      "oops",
      "git",
      "sttus",
      "OOPS_ARGUMENT_PLACEHOLDER",
      "--yes",
      "-d",
    ]);
    expect(placeholder.yes).toBe(true);
    expect(placeholder.debug).toBe(true);
    expect(placeholder.command).toEqual(["git", "sttus"]);

    expect(() => parser.parse(["oops", "--yes", "--repeat"])).toThrow(ShellError);
    expect(() => parser.parse(["oops", "--unknown-flag"])).toThrow(ShellError);
  });

  it("loads Settings from config file, OOPS_* env, and CLI args with priority", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "oops-conf-"));
    const prevCfg = process.env.OOPS_CONFIG_DIR;
    const prevAlias = process.env.OOPS_ALIAS;
    const prevWait = process.env.OOPS_WAIT_COMMAND;
    try {
      fs.writeFileSync(
        path.join(tmp, "settings.json"),
        JSON.stringify({ wait_command: 7, alias: "filealias" }),
        "utf8",
      );
      process.env.OOPS_CONFIG_DIR = tmp;
      process.env.OOPS_ALIAS = "env_oops";
      process.env.OOPS_WAIT_COMMAND = "12";

      settings.init({ debug: true });
      expect(settings.data.alias).toBe("env_oops");
      expect(settings.data.wait_command).toBe(12);
      expect(settings.data.debug).toBe(true);
    } finally {
      if (prevCfg === undefined) delete process.env.OOPS_CONFIG_DIR;
      else process.env.OOPS_CONFIG_DIR = prevCfg;
      if (prevAlias === undefined) delete process.env.OOPS_ALIAS;
      else process.env.OOPS_ALIAS = prevAlias;
      if (prevWait === undefined) delete process.env.OOPS_WAIT_COMMAND;
      else process.env.OOPS_WAIT_COMMAND = prevWait;
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("computes Ratcliff-Obershelp similarity and string helpers accurately", () => {
    const sm = new SequenceMatcher("kitten", "sitting");
    expect(sm.ratio()).toBeGreaterThan(0.5);
    expect(difflibCloseMatches("appel", ["ape", "apple", "peach", "puppy"], 2, 0.6)).toEqual([
      "apple",
      "ape",
    ]);
    expect(getClosest("brnch", ["checkout", "branch", "merge"])).toBe("branch");
    expect(getCloseMatches("xyz", ["abc", "def"])).toEqual([]);
    expect(replaceArgument("git brnch -v", "brnch", "branch")).toBe("git branch -v");
    expect(replaceCommand(new Command("git brnch", ""), "brnch", ["branch"])).toEqual([
      "git branch",
    ]);
  });

  it("persists Cache safely via JSON and recovers from corruption", () => {
    cacheConfig.disabled = false;
    memoizeConfig.disabled = false;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "oops-cache-"));
    const prevCache = process.env.XDG_CACHE_HOME;
    try {
      process.env.XDG_CACHE_HOME = tmp;
      const dep = path.join(tmp, "dep.txt");
      fs.writeFileSync(dep, "v1", "utf8");

      const c = new Cache();
      let calls = 0;
      const first = c.getValue("testKey", [dep], ["arg1"], () => {
        calls++;
        return { count: calls };
      });
      const second = c.getValue("testKey", [dep], ["arg1"], () => {
        calls++;
        return { count: calls };
      });
      expect(first).toEqual({ count: 1 });
      expect(second).toEqual({ count: 1 });
      expect(calls).toBe(1);

      const cacheFile = path.join(tmp, "oops", "cache.json");
      expect(fs.existsSync(cacheFile)).toBe(true);

      // Corrupt JSON cache recovers without throwing
      fs.writeFileSync(cacheFile, "{not-valid-json", "utf8");
      const c2 = new Cache();
      const recovered = c2.getValue("testKey", [dep], ["arg1"], () => {
        calls++;
        return { count: calls };
      });
      expect(recovered).toEqual({ count: 2 });

      // memoize skips when memoizeConfig.disabled=false caches normally
      let mCalls = 0;
      const mFn = memoize((x: number) => {
        mCalls++;
        return x * 2;
      });
      expect(mFn(5)).toBe(10);
      expect(mFn(5)).toBe(10);
      expect(mCalls).toBe(1);
      expect(DEFAULT_PRIORITY).toBe(1000);
      expect(BUNDLED_RULE_NAMES.length).toBe(178);
    } finally {
      if (prevCache === undefined) delete process.env.XDG_CACHE_HOME;
      else process.env.XDG_CACHE_HOME = prevCache;
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
