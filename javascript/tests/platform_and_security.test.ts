import { afterEach, beforeEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import {
  ACTION_ABORT,
  ACTION_NEXT,
  ACTION_PREVIOUS,
  ACTION_SELECT,
  BUNDLED_RULE_DEFINITIONS,
  BrowserRuntimeAdapter,
  Command,
  CommandSelector,
  CorrectedCommand,
  KEY_CTRL_C,
  KEY_DOWN,
  KEY_UP,
  NodeRuntimeAdapter,
  UnsupportedPlatformError,
  getNoMatchMessage,
  listTarEntries,
  listZipEntries,
  mapKeyToAction,
  selectCommand,
  setRuntime,
  settings,
} from "../src/index.js";
import * as browserEntry from "../src/browser.js";
import { BashShell } from "../src/shells/bash.js";
import { FishShell } from "../src/shells/fish.js";
import { PowershellShell } from "../src/shells/powershell.js";
import { TcshShell } from "../src/shells/tcsh.js";
import { ZshShell } from "../src/shells/zsh.js";
import { groupLogByCalls, renderTerminalLines, rerunGetOutput, rerunGetOutputAsync } from "../src/output_readers/index.js";
import { Parser } from "../src/parser.js";

function buildTarBuffer(entries: Array<{ name: string; content: string }>): Buffer {
  const blocks: Buffer[] = [];
  for (const entry of entries) {
    const data = Buffer.from(entry.content, "utf8");
    const header = Buffer.alloc(512, 0);
    header.write(entry.name, 0, "utf8");
    header.write("0000644\0", 100, "utf8");
    header.write("0000000\0", 108, "utf8");
    header.write("0000000\0", 116, "utf8");
    header.write(data.length.toString(8).padStart(11, "0") + "\0", 124, "utf8");
    header.write("00000000000\0", 136, "utf8");
    header.fill(" ", 148, 156);
    header.write("0", 156, "utf8");
    let sum = 0;
    for (let i = 0; i < 512; i++) sum += header[i]!;
    header.write(sum.toString(8).padStart(6, "0") + "\0 ", 148, "utf8");
    blocks.push(header);
    if (data.length > 0) {
      const padded = Buffer.alloc(Math.ceil(data.length / 512) * 512, 0);
      data.copy(padded);
      blocks.push(padded);
    }
  }
  blocks.push(Buffer.alloc(1024, 0));
  return Buffer.concat(blocks);
}

function buildZipBuffer(filenames: string[]): Buffer {
  const localChunks: Buffer[] = [];
  const cdChunks: Buffer[] = [];
  let offset = 0;
  for (const fname of filenames) {
    const nameBuf = Buffer.from(fname, "utf8");
    const lfh = Buffer.alloc(30 + nameBuf.length, 0);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4);
    lfh.writeUInt16LE(nameBuf.length, 26);
    nameBuf.copy(lfh, 30);
    localChunks.push(lfh);

    const cdh = Buffer.alloc(46 + nameBuf.length, 0);
    cdh.writeUInt32LE(0x02014b50, 0);
    cdh.writeUInt16LE(20, 4);
    cdh.writeUInt16LE(20, 6);
    cdh.writeUInt16LE(nameBuf.length, 28);
    cdh.writeUInt32LE(offset, 42);
    nameBuf.copy(cdh, 46);
    cdChunks.push(cdh);

    offset += lfh.length;
  }
  const cdBuf = Buffer.concat(cdChunks);
  const eocd = Buffer.alloc(22, 0);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(filenames.length, 8);
  eocd.writeUInt16LE(filenames.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...localChunks, cdBuf, eocd]);
}

describe("Platform, Browser compatibility, Shells, Archives, and Security", () => {
  const originalCwd = process.cwd();

  beforeEach(() => {
    setRuntime(new NodeRuntimeAdapter());
    settings.reset();
  });

  afterEach(() => {
    process.chdir(originalCwd);
    setRuntime(new NodeRuntimeAdapter());
    settings.reset();
  });

  it("keeps browser entrypoint and all rules completely free of static node:* imports", () => {
    const srcRoot = path.resolve(__dirname, "..", "src");
    const walkTs = (dir: string): string[] => {
      const files: string[] = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) files.push(...walkTs(full));
        else if (entry.name.endsWith(".ts")) files.push(full);
      }
      return files;
    };
    const allowedNodeFiles = new Set(["node.ts", "archive.ts", "cli.ts", "firstuseCli.ts"]);
    for (const file of walkTs(srcRoot)) {
      const text = fs.readFileSync(file, "utf8");
      const base = path.basename(file);
      if (!allowedNodeFiles.has(base)) {
        expect(text, `Unexpected node: import in ${base}`).not.toMatch(/from\s+["']node:/);
      }
    }

    setRuntime(new BrowserRuntimeAdapter({ LC_ALL: "en_US.UTF-8" }));
    const corrector = new browserEntry.Corrector();
    const fixes = corrector.getCorrectedCommands(new Command("cd..", "cd..: command not found"));
    expect(fixes[0]?.script).toBe("cd ..");
    expect(() => browserEntry.getRuntime().readFile("/etc/passwd")).toThrow(UnsupportedPlatformError);
  });

  it("generates shell aliases with default oops and custom alias names", () => {
    for (const Sh of [BashShell, ZshShell, FishShell, PowershellShell, TcshShell]) {
      const s = new Sh();
      expect(s.appAlias("oops")).toContain("oops");
      expect(s.appAlias("customfix")).toContain("customfix");
      expect(s.and_("a", "b")).toBeTruthy();
      expect(s.or_("a", "b")).toBeTruthy();
    }
    const ps = new PowershellShell();
    expect(ps.appAlias("oops")).toContain("function oops");
  });

  it("reads real tar, tar.gz, and zip archives without external dependencies", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "oops-arch-"));
    try {
      const tarFile = path.join(tmp, "sample.tar");
      const tgzFile = path.join(tmp, "sample.tgz");
      const zipFile = path.join(tmp, "sample.zip");
      const tarBuf = buildTarBuffer([
        { name: "inside.txt", content: "hello" },
        { name: "../escape.txt", content: "bad" },
      ]);
      fs.writeFileSync(tarFile, tarBuf);
      fs.writeFileSync(tgzFile, zlib.gzipSync(tarBuf));
      fs.writeFileSync(zipFile, buildZipBuffer(["safe.txt", "../evil.txt"]));

      expect(listTarEntries(tarFile)).toEqual(["inside.txt", "../escape.txt"]);
      expect(listTarEntries(tgzFile)).toEqual(["inside.txt", "../escape.txt"]);
      expect(listZipEntries(zipFile)).toEqual(["safe.txt", "../evil.txt"]);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("blocks archive path traversal during dirty_untar and dirty_unzip sideEffects", () => {
    const workspace = fs.mkdtempSync(path.join(os.tmpdir(), "oops-sec-zip-"));
    const outsideVictim = path.join(workspace, "victim.txt");
    const workCwd = path.join(workspace, "sub");
    fs.mkdirSync(workCwd);
    fs.writeFileSync(outsideVictim, "MUST SURVIVE", "utf8");
    try {
      process.chdir(workCwd);
      fs.writeFileSync(path.join(workCwd, "in.txt"), "remove me", "utf8");
      const zipPath = path.join(workCwd, "evil.zip");
      fs.writeFileSync(zipPath, buildZipBuffer(["in.txt", "../victim.txt"]));

      const dirtyUnzip = BUNDLED_RULE_DEFINITIONS.find((r) => r.name === "dirty_unzip")!;
      const cmd = new Command("unzip evil.zip", "");
      expect(dirtyUnzip.match(cmd)).toBe(true);
      dirtyUnzip.sideEffect!(cmd, "unzip evil.zip -d evil");

      expect(fs.existsSync(path.join(workCwd, "in.txt"))).toBe(false);
      expect(fs.existsSync(outsideVictim)).toBe(true);
    } finally {
      process.chdir(originalCwd);
      fs.rmSync(workspace, { recursive: true, force: true });
    }
  });

  it("restricts ssh_known_hosts sideEffect to valid known_hosts files and bounded line numbers", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "oops-ssh-"));
    try {
      const kh = path.join(tmp, "known_hosts");
      const arbitrary = path.join(tmp, "authorized_keys");
      fs.writeFileSync(kh, "host1 ssh-rsa AAA\nhost2 ssh-rsa BBB\n", "utf8");
      fs.writeFileSync(arbitrary, "keep-key-1\nkeep-key-2\n", "utf8");

      const rule = BUNDLED_RULE_DEFINITIONS.find((r) => r.name === "ssh_known_hosts")!;
      const cmd = new Command(
        "ssh user@host",
        `WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!\nOffending RSA key in ${kh}:2\nOffending RSA key in ${arbitrary}:1\n`,
      );
      rule.sideEffect!(cmd, "ssh user@host");
      expect(fs.readFileSync(kh, "utf8")).toBe("host1 ssh-rsa AAA\n");
      expect(fs.readFileSync(arbitrary, "utf8")).toBe("keep-key-1\nkeep-key-2\n");
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("supports CommandSelector, keyboard actions, and custom no_match_message", async () => {
    expect(mapKeyToAction(KEY_UP)).toBe(ACTION_PREVIOUS);
    expect(mapKeyToAction(KEY_DOWN)).toBe(ACTION_NEXT);
    expect(mapKeyToAction(KEY_CTRL_C)).toBe(ACTION_ABORT);
    expect(mapKeyToAction("\n")).toBe(ACTION_SELECT);

    const c1 = new CorrectedCommand("cmd1", null, 100);
    const c2 = new CorrectedCommand("cmd2", null, 200);
    const sel = new CommandSelector([c1, c2]);
    expect(sel.value).toBe(c1);
    sel.next();
    expect(sel.value).toBe(c2);
    sel.previous();
    expect(sel.value).toBe(c1);

    expect(getNoMatchMessage()).toBe("Oops! No matching fix found");
    settings.data.no_match_message = "Custom empty msg";
    expect(getNoMatchMessage()).toBe("Custom empty msg");

    settings.data.require_confirmation = false;
    const picked = await selectCommand([c1, c2]);
    expect(picked?.script).toBe("cmd1");
    expect(await selectCommand([])).toBeNull();
  });

  it("renders ANSI sequences and runs sync/async rerun output readers", async () => {
    expect(renderTerminalLines(["\x1b[31merror\x1b[0m\r\n", "line2\b\bX"])).toEqual([
      "error",
      "linX",
    ]);
    const mark = "\u200b".repeat(10);
    const groups = groupLogByCalls(
      [`${mark}prompt$ ls`, "out1", `${mark}prompt$ git`],
      "prompt$",
    );
    expect(groups.length).toBe(2);

    const nodeBin = `"${process.execPath}"`;
    const syncOut = rerunGetOutput("echo hello", `${nodeBin} -e "console.log('hi-sync')"`);
    expect(syncOut?.trim()).toBe("hi-sync");

    const asyncOut = await rerunGetOutputAsync(
      "echo async",
      `${nodeBin} -e "console.log('hi-async')"`,
    );
    expect(asyncOut?.trim()).toBe("hi-async");

    const parser = new Parser();
    expect(parser.prepareArguments(["git", "OOPS_ARGUMENT_PLACEHOLDER", "-y"])).toEqual([
      "-y",
      "--",
      "git",
    ]);
  });

  it("supports ROS 2 workspace, ROS 1 translation, and extended Terraform rules cleanly", () => {
    const tfLock = BUNDLED_RULE_DEFINITIONS.find((r) => r.name === "terraform_init")!;
    const lockCmd = new Command("terraform plan", "Error: Inconsistent dependency lock file");
    expect(tfLock.match(lockCmd)).toBe(true);
    expect(tfLock.getNewCommand(lockCmd)).toBe("terraform init -upgrade && terraform plan");

    const tfFmt = BUNDLED_RULE_DEFINITIONS.find((r) => r.name === "terraform_fmt_and_flags")!;
    expect(tfFmt.getNewCommand(new Command("terraform fmt -check", "main.tf\n"))).toEqual([
      "terraform fmt",
      "terraform fmt -recursive",
    ]);

    const rosSrc = BUNDLED_RULE_DEFINITIONS.find((r) => r.name === "colcon_build")!;
    expect((rosSrc.getNewCommand(new Command("colcon biuld", "invalid choice: 'biuld'")) as string[])[0]).toBe(
      "colcon build",
    );

    const r1 = BUNDLED_RULE_DEFINITIONS.find((r) => r.name === "ros1_to_ros2")!;
    setRuntime(new BrowserRuntimeAdapter({ ROS_DISTRO: "humble" }));
    expect(
      r1.getNewCommand(new Command("catkin_make --pkg my_pkg", "catkin_make: command not found")),
    ).toBe("colcon build --packages-select my_pkg");
  });
});
