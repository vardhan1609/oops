"use strict";
/** Bundled Git, Mercurial, and SCM rules (44 rules). */
Object.defineProperty(exports, "__esModule", { value: true });
exports.gitRules = void 0;
const runtime_js_1 = require("../platform/runtime.cjs");
const index_js_1 = require("../shells/index.cjs");
const index_js_2 = require("../specific/index.cjs");
const utils_js_1 = require("../utils.cjs");
const _helpers_js_1 = require("./_helpers.cjs");
const getMissingGitFile = (0, utils_js_1.memoize)((command) => {
    const match = /error: pathspec '([^']*)' did not match any file\(s\) known to git\./.exec(command.output ?? "");
    if (match && (0, runtime_js_1.getRuntime)().exists(match[1])) {
        return match[1];
    }
    return null;
});
const first0Flag = (0, utils_js_1.memoize)((parts) => {
    return parts.find((p) => p.length === 2 && p.startsWith("0")) ?? null;
});
function getGitBranches() {
    const branches = [];
    for (let line of (0, _helpers_js_1.runCommandLines)(["git", "branch", "-a", "--no-color", "--no-column"])) {
        if (line.includes("->"))
            continue;
        if (line.startsWith("*")) {
            line = line.split(" ")[1] ?? "";
        }
        if (line.trim().startsWith("remotes/")) {
            line = line.split("/").slice(2).join("/");
        }
        const trimmed = line.trim();
        if (trimmed)
            branches.push(trimmed);
    }
    return branches;
}
function getUpstreamOptionIndex(parts) {
    const idxLong = parts.indexOf("--set-upstream");
    if (idxLong !== -1)
        return idxLong;
    const idxShort = parts.indexOf("-u");
    return idxShort !== -1 ? idxShort : null;
}
function gitRmFixes(command) {
    const parts = command.scriptParts;
    const idx = parts.indexOf("rm") + 1;
    const cached = [...parts];
    cached.splice(idx, 0, "--cached");
    const forced = [...parts];
    forced.splice(idx, 0, "-f");
    return [cached.join(" "), forced.join(" ")];
}
const getActualScm = (0, utils_js_1.memoize)(() => {
    const rt = (0, runtime_js_1.getRuntime)();
    if (rt.isDir(".git"))
        return "git";
    if (rt.isDir(".hg"))
        return "hg";
    return null;
});
exports.gitRules = [
    {
        name: "git_add",
        match: (0, index_js_2.gitSupportMatch)((cmd) => (cmd.output ?? "").includes("did not match any file(s) known to git.") &&
            Boolean(getMissingGitFile(cmd))),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => {
            const missing = getMissingGitFile(cmd);
            return index_js_1.shell.and_(`git add -- ${missing}`, cmd.script);
        }),
    },
    {
        name: "git_add_force",
        match: (0, index_js_2.gitSupportMatch)((cmd) => cmd.scriptParts.includes("add") &&
            (cmd.output ?? "").includes("Use -f if you really want to add them.")),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => (0, utils_js_1.replaceArgument)(cmd.script, "add", "add --force")),
    },
    {
        name: "git_bisect_usage",
        match: (0, index_js_2.gitSupportMatch)((cmd) => cmd.scriptParts.includes("bisect") && (cmd.output ?? "").includes("usage: git bisect")),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => {
            const broken = /git bisect ([^ $]*)/.exec(cmd.script)?.[1] ?? "";
            const usage = /usage: git bisect \[([^\]]+)\]/.exec(cmd.output ?? "")?.[1] ?? "";
            return (0, utils_js_1.replaceCommand)(cmd, broken, usage.split("|"));
        }),
    },
    {
        name: "git_branch_0flag",
        match: (0, index_js_2.gitSupportMatch)((cmd) => {
            const parts = cmd.scriptParts;
            return parts[1] === "branch" && first0Flag(parts) !== null;
        }),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => {
            const branchName = first0Flag(cmd.scriptParts);
            const fixedFlag = branchName.replace("0", "-");
            const fixedScript = cmd.script.replace(branchName, fixedFlag);
            const out = cmd.output ?? "";
            if (out.includes("A branch named '") && out.includes("' already exists.")) {
                return index_js_1.shell.and_(`git branch -D ${branchName}`, fixedScript);
            }
            return fixedScript;
        }),
    },
    {
        name: "git_branch_delete",
        match: (0, index_js_2.gitSupportMatch)((cmd) => cmd.script.includes("branch -d") &&
            (cmd.output ?? "").includes("If you are sure you want to delete it")),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => (0, utils_js_1.replaceArgument)(cmd.script, "-d", "-D")),
    },
    {
        name: "git_branch_delete_checked_out",
        match: (0, index_js_2.gitSupportMatch)((cmd) => {
            const out = cmd.output ?? "";
            return ((cmd.script.includes("branch -d") || cmd.script.includes("branch -D")) &&
                out.includes("error: Cannot delete branch '") &&
                out.includes("' checked out at '"));
        }),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => index_js_1.shell.and_("git checkout master", (0, utils_js_1.replaceArgument)(cmd.script, "-d", "-D"))),
    },
    {
        name: "git_branch_exists",
        match: (0, index_js_2.gitSupportMatch)((cmd) => {
            const out = cmd.output ?? "";
            return out.includes("fatal: A branch named '") && out.includes("' already exists.");
        }),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => {
            const rawName = /fatal: A branch named '(.+)' already exists\./.exec(cmd.output ?? "")?.[1] ?? "";
            const branchName = rawName.replace(/'/g, "\\'");
            const templates = [
                ["git branch -d {0}", "git branch {0}"],
                ["git branch -d {0}", "git checkout -b {0}"],
                ["git branch -D {0}", "git branch {0}"],
                ["git branch -D {0}", "git checkout -b {0}"],
                ["git checkout {0}"],
            ];
            return templates.map((tpl) => index_js_1.shell.and_(...tpl).replace(/\{0\}/g, branchName));
        }),
    },
    {
        name: "git_branch_list",
        match: (0, index_js_2.gitSupportMatch)((cmd) => {
            const rest = cmd.scriptParts.slice(1);
            return rest.length === 2 && rest[0] === "branch" && rest[1] === "list";
        }),
        getNewCommand: (0, index_js_2.gitSupportFix)(() => index_js_1.shell.and_("git branch --delete list", "git branch")),
    },
    {
        name: "git_checkout",
        match: (0, index_js_2.gitSupportMatch)((cmd) => {
            const out = cmd.output ?? "";
            return (out.includes("did not match any file(s) known to git") &&
                !out.includes("Did you forget to 'git add'?"));
        }),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => {
            const missing = /error: pathspec '([^']*)' did not match any file\(s\) known to git/.exec(cmd.output ?? "")?.[1] ?? "";
            const closestBranch = (0, utils_js_1.getClosest)(missing, getGitBranches(), 0.6, false);
            const out = [];
            if (closestBranch) {
                out.push((0, utils_js_1.replaceArgument)(cmd.script, missing, closestBranch));
            }
            if (cmd.scriptParts[1] === "checkout") {
                out.push((0, utils_js_1.replaceArgument)(cmd.script, "checkout", "checkout -b"));
            }
            if (out.length === 0) {
                out.push(index_js_1.shell.and_(`git branch ${missing}`, cmd.script));
            }
            return out;
        }),
    },
    {
        name: "git_clone_git_clone",
        match: (0, index_js_2.gitSupportMatch)((cmd) => cmd.script.includes(" git clone ") &&
            (cmd.output ?? "").includes("fatal: Too many arguments.")),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => cmd.script.replace(" git clone ", " ")),
    },
    {
        name: "git_clone_missing",
        match: (cmd) => {
            const parts = cmd.scriptParts;
            if (parts.length !== 1)
                return false;
            const out = cmd.output ?? "";
            if ((0, utils_js_1.which)(parts[0]) ||
                !(out.includes("No such file or directory") ||
                    out.includes("not found") ||
                    out.includes("is not recognised as"))) {
                return false;
            }
            if (cmd.script.startsWith("http://") || cmd.script.startsWith("https://")) {
                try {
                    const parsed = new URL(cmd.script);
                    return Boolean(parsed.host);
                }
                catch {
                    return false;
                }
            }
            if (cmd.script.startsWith("ssh://"))
                return true;
            return cmd.script.includes("@") && cmd.script.includes(":");
        },
        getNewCommand: (cmd) => `git clone ${cmd.script}`,
    },
    {
        name: "git_commit_add",
        match: (0, index_js_2.gitSupportMatch)((cmd) => cmd.scriptParts.includes("commit") &&
            (cmd.output ?? "").includes("no changes added to commit")),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => [
            (0, utils_js_1.replaceArgument)(cmd.script, "commit", "commit -a"),
            (0, utils_js_1.replaceArgument)(cmd.script, "commit", "commit -p"),
        ]),
    },
    {
        name: "git_commit_amend",
        match: (0, index_js_2.gitSupportMatch)((cmd) => cmd.scriptParts.includes("commit")),
        getNewCommand: (0, index_js_2.gitSupportFix)(() => "git commit --amend"),
    },
    {
        name: "git_commit_reset",
        match: (0, index_js_2.gitSupportMatch)((cmd) => cmd.scriptParts.includes("commit")),
        getNewCommand: (0, index_js_2.gitSupportFix)(() => "git reset HEAD~"),
    },
    {
        name: "git_diff_no_index",
        match: (0, index_js_2.gitSupportMatch)((cmd) => {
            const files = cmd.scriptParts.slice(2).filter((a) => !a.startsWith("-"));
            return (cmd.script.includes("diff") &&
                !cmd.script.includes("--no-index") &&
                files.length === 2);
        }),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => (0, utils_js_1.replaceArgument)(cmd.script, "diff", "diff --no-index")),
    },
    {
        name: "git_diff_staged",
        match: (0, index_js_2.gitSupportMatch)((cmd) => cmd.script.includes("diff") && !cmd.script.includes("--staged")),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => (0, utils_js_1.replaceArgument)(cmd.script, "diff", "diff --staged")),
    },
    {
        name: "git_fix_stash",
        match: (0, index_js_2.gitSupportMatch)((cmd) => {
            const parts = cmd.scriptParts;
            return parts.length > 1 && parts[1] === "stash" && (cmd.output ?? "").includes("usage:");
        }),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => {
            const stashCommands = ["apply", "branch", "clear", "drop", "list", "pop", "save", "show"];
            const parts = cmd.scriptParts;
            const stashCmd = parts[2] ?? "";
            const fixed = stashCmd ? (0, utils_js_1.getClosest)(stashCmd, stashCommands, 0.6, false) : null;
            if (fixed !== null) {
                return (0, utils_js_1.replaceArgument)(cmd.script, stashCmd, fixed);
            }
            parts.splice(2, 0, "save");
            return parts.join(" ");
        }),
    },
    {
        name: "git_flag_after_filename",
        match: (0, index_js_2.gitSupportMatch)((cmd) => {
            const out = cmd.output ?? "";
            return (/fatal: bad flag '(.*?)' used after filename/.test(out) ||
                /fatal: option '(.*?)' must come before non-option arguments/.test(out));
        }),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => {
            const parts = cmd.scriptParts;
            const out = cmd.output ?? "";
            const m = /fatal: bad flag '(.*?)' used after filename/.exec(out) ??
                /fatal: option '(.*?)' must come before non-option arguments/.exec(out);
            const badFlag = m?.[1] ?? "";
            const badIdx = parts.indexOf(badFlag);
            let fileIdx = 0;
            for (let i = badIdx - 1; i >= 0; i--) {
                if (!parts[i].startsWith("-")) {
                    fileIdx = i;
                    break;
                }
            }
            const tmp = parts[badIdx];
            parts[badIdx] = parts[fileIdx];
            parts[fileIdx] = tmp;
            return parts.join(" ");
        }),
    },
    {
        name: "git_help_aliased",
        match: (0, index_js_2.gitSupportMatch)((cmd) => cmd.script.includes("help") && (cmd.output ?? "").includes(" is aliased to ")),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => {
            const parts = (cmd.output ?? "").split("`");
            const tail = parts.slice(2).join("`");
            const aliased = tail.split("'")[0]?.split(" ")[0] ?? "";
            return `git help ${aliased}`;
        }),
    },
    {
        name: "git_hook_bypass",
        priority: 1100,
        requiresOutput: false,
        match: (0, index_js_2.gitSupportMatch)((cmd) => ["am", "commit", "push"].some((h) => cmd.scriptParts.includes(h))),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => {
            const hooked = ["am", "commit", "push"].find((h) => cmd.scriptParts.includes(h));
            return (0, utils_js_1.replaceArgument)(cmd.script, hooked, `${hooked} --no-verify`);
        }),
    },
    {
        name: "git_lfs_mistype",
        match: (0, index_js_2.gitSupportMatch)((cmd) => cmd.script.includes("lfs") && (cmd.output ?? "").includes("Did you mean this?")),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => {
            const out = cmd.output ?? "";
            const broken = /Error: unknown command "([^"]*)" for "git-lfs"/.exec(out)?.[1] ?? "";
            const matched = (0, utils_js_1.getAllMatchedCommands)(out, ["Did you mean", " for usage."]);
            return (0, utils_js_1.replaceCommand)(cmd, broken, matched);
        }),
    },
    {
        name: "git_main_master",
        priority: 1200,
        match: (0, index_js_2.gitSupportMatch)((cmd) => {
            const out = cmd.output ?? "";
            return out.includes("'master'") || out.includes("'main'");
        }),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => (cmd.output ?? "").includes("'master'")
            ? cmd.script.replace(/master/g, "main")
            : cmd.script.replace(/main/g, "master")),
    },
    {
        name: "git_merge",
        match: (0, index_js_2.gitSupportMatch)((cmd) => {
            const out = cmd.output ?? "";
            return (cmd.script.includes("merge") &&
                out.includes(" - not something we can merge") &&
                out.includes("Did you mean this?"));
        }),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => {
            const out = cmd.output ?? "";
            const unknownBranch = /merge: (.+) - not something we can merge/.exec(out)?.[1] ?? "";
            const remoteBranch = /Did you mean this\?\n\t([^\n]+)/.exec(out)?.[1] ?? "";
            return (0, utils_js_1.replaceArgument)(cmd.script, unknownBranch, remoteBranch);
        }),
    },
    {
        name: "git_merge_unrelated",
        match: (0, index_js_2.gitSupportMatch)((cmd) => cmd.script.includes("merge") &&
            (cmd.output ?? "").includes("fatal: refusing to merge unrelated histories")),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => `${cmd.script} --allow-unrelated-histories`),
    },
    {
        name: "git_not_command",
        match: (0, index_js_2.gitSupportMatch)((cmd) => {
            const out = cmd.output ?? "";
            return (out.includes(" is not a git command. See 'git --help'.") &&
                (out.includes("The most similar command") || out.includes("Did you mean")));
        }),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => {
            const out = cmd.output ?? "";
            const broken = /git: '([^']*)' is not a git command/.exec(out)?.[1] ?? "";
            const matched = (0, utils_js_1.getAllMatchedCommands)(out, ["The most similar command", "Did you mean"]);
            return (0, utils_js_1.replaceCommand)(cmd, broken, matched);
        }),
    },
    {
        name: "git_pull",
        match: (0, index_js_2.gitSupportMatch)((cmd) => cmd.script.includes("pull") && (cmd.output ?? "").includes("set-upstream")),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => {
            const lines = (cmd.output ?? "").split("\n");
            const line = (lines.at(-3) ?? "").trim();
            const branch = line.split(" ").at(-1) ?? "";
            const setUpstream = line.replace("<remote>", "origin").replace("<branch>", branch);
            return index_js_1.shell.and_(setUpstream, cmd.script);
        }),
    },
    {
        name: "git_pull_clone",
        match: (0, index_js_2.gitSupportMatch)((cmd) => {
            const out = cmd.output ?? "";
            return (out.includes("fatal: Not a git repository") &&
                out.includes("Stopping at filesystem boundary (GIT_DISCOVERY_ACROSS_FILESYSTEM not set)."));
        }),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => (0, utils_js_1.replaceArgument)(cmd.script, "pull", "clone")),
    },
    {
        name: "git_pull_uncommitted_changes",
        match: (0, index_js_2.gitSupportMatch)((cmd) => {
            const out = cmd.output ?? "";
            return (cmd.script.includes("pull") &&
                (out.includes("You have unstaged changes") || out.includes("contains uncommitted changes")));
        }),
        getNewCommand: (0, index_js_2.gitSupportFix)(() => index_js_1.shell.and_("git stash", "git pull", "git stash pop")),
    },
    {
        name: "git_push",
        match: (0, index_js_2.gitSupportMatch)((cmd) => cmd.scriptParts.includes("push") &&
            (cmd.output ?? "").includes("git push --set-upstream")),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => {
            const parts = cmd.scriptParts;
            const upstreamIdx = getUpstreamOptionIndex(parts);
            if (upstreamIdx !== null) {
                parts.splice(upstreamIdx, 1);
                if (parts.length > upstreamIdx) {
                    parts.splice(upstreamIdx, 1);
                }
            }
            else {
                const pushIdx = parts.indexOf("push") + 1;
                while (parts.length > pushIdx && !parts.at(-1).startsWith("-")) {
                    parts.pop();
                }
            }
            const matches = Array.from((cmd.output ?? "").matchAll(/git push (.*)/g));
            const rawArgs = (matches.at(-1)?.[1] ?? "").replace(/'/g, "\\'").trim();
            return (0, utils_js_1.replaceArgument)(parts.join(" "), "push", `push ${rawArgs}`);
        }),
    },
    {
        name: "git_push_different_branch_names",
        match: (0, index_js_2.gitSupportMatch)((cmd) => cmd.script.includes("push") &&
            (cmd.output ?? "").includes("The upstream branch of your current branch does not match")),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => {
            const m = /^ +(git push [^\s]+ [^\s]+)/m.exec(cmd.output ?? "");
            return m?.[1] ?? "";
        }),
    },
    {
        name: "git_push_force",
        enabledByDefault: false,
        match: (0, index_js_2.gitSupportMatch)((cmd) => {
            const out = cmd.output ?? "";
            return (cmd.script.includes("push") &&
                out.includes("! [rejected]") &&
                out.includes("failed to push some refs to") &&
                out.includes("Updates were rejected because the tip of your current branch is behind"));
        }),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => (0, utils_js_1.replaceArgument)(cmd.script, "push", "push --force-with-lease")),
    },
    {
        name: "git_push_pull",
        match: (0, index_js_2.gitSupportMatch)((cmd) => {
            const out = cmd.output ?? "";
            return (cmd.script.includes("push") &&
                out.includes("! [rejected]") &&
                out.includes("failed to push some refs to") &&
                (out.includes("Updates were rejected because the tip of your current branch is behind") ||
                    out.includes("Updates were rejected because the remote contains work that you do")));
        }),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => index_js_1.shell.and_((0, utils_js_1.replaceArgument)(cmd.script, "push", "pull"), cmd.script)),
    },
    {
        name: "git_push_without_commits",
        match: (0, index_js_2.gitSupportMatch)((cmd) => /src refspec \w+ does not match any/.test(cmd.output ?? "")),
        getNewCommand: (cmd) => index_js_1.shell.and_('git commit -m "Initial commit"', cmd.script),
    },
    {
        name: "git_rebase_merge_dir",
        match: (0, index_js_2.gitSupportMatch)((cmd) => {
            const out = cmd.output ?? "";
            return (cmd.script.includes(" rebase") &&
                out.includes("It seems that there is already a rebase-merge directory") &&
                out.includes("I wonder if you are in the middle of another rebase"));
        }),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => {
            const rmCmd = ((cmd.output ?? "").split("\n").at(-4) ?? "").trim();
            const candidates = [
                "git rebase --continue",
                "git rebase --abort",
                "git rebase --skip",
                rmCmd,
            ];
            return (0, utils_js_1.getCloseMatches)(cmd.script, candidates, 4, 0);
        }),
    },
    {
        name: "git_rebase_no_changes",
        match: (0, index_js_2.gitSupportMatch)((cmd) => cmd.scriptParts.includes("rebase") &&
            cmd.scriptParts.includes("--continue") &&
            (cmd.output ?? "").includes("No changes - did you forget to use 'git add'?")),
        getNewCommand: () => "git rebase --skip",
    },
    {
        name: "git_remote_delete",
        match: (0, index_js_2.gitSupportMatch)((cmd) => cmd.script.includes("remote delete")),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => cmd.script.replace("delete", "remove")),
    },
    {
        name: "git_remote_seturl_add",
        match: (0, index_js_2.gitSupportMatch)((cmd) => cmd.script.includes("set-url") &&
            (cmd.output ?? "").includes("fatal: No such remote")),
        getNewCommand: (cmd) => (0, utils_js_1.replaceArgument)(cmd.script, "set-url", "add"),
    },
    {
        name: "git_rm_local_modifications",
        match: (0, index_js_2.gitSupportMatch)((cmd) => {
            const out = cmd.output ?? "";
            return (cmd.script.includes(" rm ") &&
                out.includes("error: the following file has local modifications") &&
                out.includes("use --cached to keep the file, or -f to force removal"));
        }),
        getNewCommand: (0, index_js_2.gitSupportFix)(gitRmFixes),
    },
    {
        name: "git_rm_recursive",
        match: (0, index_js_2.gitSupportMatch)((cmd) => {
            const out = cmd.output ?? "";
            return (cmd.script.includes(" rm ") &&
                out.includes("fatal: not removing '") &&
                out.includes("' recursively without -r"));
        }),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => {
            const parts = cmd.scriptParts;
            parts.splice(parts.indexOf("rm") + 1, 0, "-r");
            return parts.join(" ");
        }),
    },
    {
        name: "git_rm_staged",
        match: (0, index_js_2.gitSupportMatch)((cmd) => {
            const out = cmd.output ?? "";
            return (cmd.script.includes(" rm ") &&
                out.includes("error: the following file has changes staged in the index") &&
                out.includes("use --cached to keep the file, or -f to force removal"));
        }),
        getNewCommand: (0, index_js_2.gitSupportFix)(gitRmFixes),
    },
    {
        name: "git_stash",
        match: (0, index_js_2.gitSupportMatch)((cmd) => (cmd.output ?? "").includes("or stash them")),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => index_js_1.shell.and_("git stash", cmd.script)),
    },
    {
        name: "git_stash_pop",
        priority: 900,
        match: (0, index_js_2.gitSupportMatch)((cmd) => cmd.script.includes("stash") &&
            cmd.script.includes("pop") &&
            (cmd.output ?? "").includes("Your local changes to the following files would be overwritten by merge")),
        getNewCommand: (0, index_js_2.gitSupportFix)(() => index_js_1.shell.and_("git add --update", "git stash pop", "git reset .")),
    },
    {
        name: "git_tag_force",
        match: (0, index_js_2.gitSupportMatch)((cmd) => cmd.scriptParts.includes("tag") && (cmd.output ?? "").includes("already exists")),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => (0, utils_js_1.replaceArgument)(cmd.script, "tag", "tag --force")),
    },
    {
        name: "git_two_dashes",
        match: (0, index_js_2.gitSupportMatch)((cmd) => {
            const out = cmd.output ?? "";
            return out.includes("error: did you mean `") && out.includes("` (with two dashes ?)");
        }),
        getNewCommand: (0, index_js_2.gitSupportFix)((cmd) => {
            const to = (cmd.output ?? "").split("`")[1] ?? "";
            return (0, utils_js_1.replaceArgument)(cmd.script, to.slice(1), to);
        }),
    },
    {
        name: "mercurial",
        match: (0, utils_js_1.forApp)(["hg"], (cmd) => {
            const out = cmd.output ?? "";
            return ((out.includes("hg: unknown command") && out.includes("(did you mean one of ")) ||
                (out.includes("hg: command '") && out.includes("' is ambiguous:")));
        }),
        getNewCommand: (cmd) => {
            const out = cmd.output ?? "";
            let possib = [];
            const m1 = /\n\(did you mean one of ([^?]+)\?\)/.exec(out);
            if (m1)
                possib = m1[1].split(", ");
            else {
                const m2 = /\n {4}([^$]+)$/.exec(out);
                if (m2)
                    possib = m2[1].split(" ");
            }
            const parts = cmd.scriptParts;
            parts[1] = (0, utils_js_1.getClosest)(parts[1] ?? "", possib) ?? parts[1];
            return parts.join(" ");
        },
    },
    {
        name: "scm_correction",
        match: (0, utils_js_1.forApp)(["git", "hg"], (cmd) => {
            const scm = cmd.scriptParts[0] ?? "";
            const wrongPatterns = {
                git: "fatal: Not a git repository",
                hg: "abort: no repository found",
            };
            const pattern = wrongPatterns[scm];
            return Boolean(pattern && (cmd.output ?? "").includes(pattern) && getActualScm());
        }),
        getNewCommand: (cmd) => {
            const scm = getActualScm();
            return [scm, ...cmd.scriptParts.slice(1)].join(" ");
        },
    },
];
//# sourceMappingURL=gitRules.js.map