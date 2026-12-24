/** Bundled Git, Mercurial, and SCM rules (44 rules). */
import { getRuntime } from "../platform/runtime.js";
import { shell } from "../shells/index.js";
import { gitSupportFix, gitSupportMatch } from "../specific/index.js";
import { forApp, getAllMatchedCommands, getCloseMatches, getClosest, memoize, replaceArgument, replaceCommand, which, } from "../utils.js";
import { runCommandLines } from "./_helpers.js";
const getMissingGitFile = memoize((command) => {
    const match = /error: pathspec '([^']*)' did not match any file\(s\) known to git\./.exec(command.output ?? "");
    if (match && getRuntime().exists(match[1])) {
        return match[1];
    }
    return null;
});
const first0Flag = memoize((parts) => {
    return parts.find((p) => p.length === 2 && p.startsWith("0")) ?? null;
});
function getGitBranches() {
    const branches = [];
    for (let line of runCommandLines(["git", "branch", "-a", "--no-color", "--no-column"])) {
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
const getActualScm = memoize(() => {
    const rt = getRuntime();
    if (rt.isDir(".git"))
        return "git";
    if (rt.isDir(".hg"))
        return "hg";
    return null;
});
export const gitRules = [
    {
        name: "git_add",
        match: gitSupportMatch((cmd) => (cmd.output ?? "").includes("did not match any file(s) known to git.") &&
            Boolean(getMissingGitFile(cmd))),
        getNewCommand: gitSupportFix((cmd) => {
            const missing = getMissingGitFile(cmd);
            return shell.and_(`git add -- ${missing}`, cmd.script);
        }),
    },
    {
        name: "git_add_force",
        match: gitSupportMatch((cmd) => cmd.scriptParts.includes("add") &&
            (cmd.output ?? "").includes("Use -f if you really want to add them.")),
        getNewCommand: gitSupportFix((cmd) => replaceArgument(cmd.script, "add", "add --force")),
    },
    {
        name: "git_bisect_usage",
        match: gitSupportMatch((cmd) => cmd.scriptParts.includes("bisect") && (cmd.output ?? "").includes("usage: git bisect")),
        getNewCommand: gitSupportFix((cmd) => {
            const broken = /git bisect ([^ $]*)/.exec(cmd.script)?.[1] ?? "";
            const usage = /usage: git bisect \[([^\]]+)\]/.exec(cmd.output ?? "")?.[1] ?? "";
            return replaceCommand(cmd, broken, usage.split("|"));
        }),
    },
    {
        name: "git_branch_0flag",
        match: gitSupportMatch((cmd) => {
            const parts = cmd.scriptParts;
            return parts[1] === "branch" && first0Flag(parts) !== null;
        }),
        getNewCommand: gitSupportFix((cmd) => {
            const branchName = first0Flag(cmd.scriptParts);
            const fixedFlag = branchName.replace("0", "-");
            const fixedScript = cmd.script.replace(branchName, fixedFlag);
            const out = cmd.output ?? "";
            if (out.includes("A branch named '") && out.includes("' already exists.")) {
                return shell.and_(`git branch -D ${branchName}`, fixedScript);
            }
            return fixedScript;
        }),
    },
    {
        name: "git_branch_delete",
        match: gitSupportMatch((cmd) => cmd.script.includes("branch -d") &&
            (cmd.output ?? "").includes("If you are sure you want to delete it")),
        getNewCommand: gitSupportFix((cmd) => replaceArgument(cmd.script, "-d", "-D")),
    },
    {
        name: "git_branch_delete_checked_out",
        match: gitSupportMatch((cmd) => {
            const out = cmd.output ?? "";
            return ((cmd.script.includes("branch -d") || cmd.script.includes("branch -D")) &&
                out.includes("error: Cannot delete branch '") &&
                out.includes("' checked out at '"));
        }),
        getNewCommand: gitSupportFix((cmd) => shell.and_("git checkout master", replaceArgument(cmd.script, "-d", "-D"))),
    },
    {
        name: "git_branch_exists",
        match: gitSupportMatch((cmd) => {
            const out = cmd.output ?? "";
            return out.includes("fatal: A branch named '") && out.includes("' already exists.");
        }),
        getNewCommand: gitSupportFix((cmd) => {
            const rawName = /fatal: A branch named '(.+)' already exists\./.exec(cmd.output ?? "")?.[1] ?? "";
            const branchName = rawName.replace(/'/g, "\\'");
            const templates = [
                ["git branch -d {0}", "git branch {0}"],
                ["git branch -d {0}", "git checkout -b {0}"],
                ["git branch -D {0}", "git branch {0}"],
                ["git branch -D {0}", "git checkout -b {0}"],
                ["git checkout {0}"],
            ];
            return templates.map((tpl) => shell.and_(...tpl).replace(/\{0\}/g, branchName));
        }),
    },
    {
        name: "git_branch_list",
        match: gitSupportMatch((cmd) => {
            const rest = cmd.scriptParts.slice(1);
            return rest.length === 2 && rest[0] === "branch" && rest[1] === "list";
        }),
        getNewCommand: gitSupportFix(() => shell.and_("git branch --delete list", "git branch")),
    },
    {
        name: "git_checkout",
        match: gitSupportMatch((cmd) => {
            const out = cmd.output ?? "";
            return (out.includes("did not match any file(s) known to git") &&
                !out.includes("Did you forget to 'git add'?"));
        }),
        getNewCommand: gitSupportFix((cmd) => {
            const missing = /error: pathspec '([^']*)' did not match any file\(s\) known to git/.exec(cmd.output ?? "")?.[1] ?? "";
            const closestBranch = getClosest(missing, getGitBranches(), 0.6, false);
            const out = [];
            if (closestBranch) {
                out.push(replaceArgument(cmd.script, missing, closestBranch));
            }
            if (cmd.scriptParts[1] === "checkout") {
                out.push(replaceArgument(cmd.script, "checkout", "checkout -b"));
            }
            if (out.length === 0) {
                out.push(shell.and_(`git branch ${missing}`, cmd.script));
            }
            return out;
        }),
    },
    {
        name: "git_clone_git_clone",
        match: gitSupportMatch((cmd) => cmd.script.includes(" git clone ") &&
            (cmd.output ?? "").includes("fatal: Too many arguments.")),
        getNewCommand: gitSupportFix((cmd) => cmd.script.replace(" git clone ", " ")),
    },
    {
        name: "git_clone_missing",
        match: (cmd) => {
            const parts = cmd.scriptParts;
            if (parts.length !== 1)
                return false;
            const out = cmd.output ?? "";
            if (which(parts[0]) ||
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
        match: gitSupportMatch((cmd) => cmd.scriptParts.includes("commit") &&
            (cmd.output ?? "").includes("no changes added to commit")),
        getNewCommand: gitSupportFix((cmd) => [
            replaceArgument(cmd.script, "commit", "commit -a"),
            replaceArgument(cmd.script, "commit", "commit -p"),
        ]),
    },
    {
        name: "git_commit_amend",
        match: gitSupportMatch((cmd) => cmd.scriptParts.includes("commit")),
        getNewCommand: gitSupportFix(() => "git commit --amend"),
    },
    {
        name: "git_commit_reset",
        match: gitSupportMatch((cmd) => cmd.scriptParts.includes("commit")),
        getNewCommand: gitSupportFix(() => "git reset HEAD~"),
    },
    {
        name: "git_diff_no_index",
        match: gitSupportMatch((cmd) => {
            const files = cmd.scriptParts.slice(2).filter((a) => !a.startsWith("-"));
            return (cmd.script.includes("diff") &&
                !cmd.script.includes("--no-index") &&
                files.length === 2);
        }),
        getNewCommand: gitSupportFix((cmd) => replaceArgument(cmd.script, "diff", "diff --no-index")),
    },
    {
        name: "git_diff_staged",
        match: gitSupportMatch((cmd) => cmd.script.includes("diff") && !cmd.script.includes("--staged")),
        getNewCommand: gitSupportFix((cmd) => replaceArgument(cmd.script, "diff", "diff --staged")),
    },
    {
        name: "git_fix_stash",
        match: gitSupportMatch((cmd) => {
            const parts = cmd.scriptParts;
            return parts.length > 1 && parts[1] === "stash" && (cmd.output ?? "").includes("usage:");
        }),
        getNewCommand: gitSupportFix((cmd) => {
            const stashCommands = ["apply", "branch", "clear", "drop", "list", "pop", "save", "show"];
            const parts = cmd.scriptParts;
            const stashCmd = parts[2] ?? "";
            const fixed = stashCmd ? getClosest(stashCmd, stashCommands, 0.6, false) : null;
            if (fixed !== null) {
                return replaceArgument(cmd.script, stashCmd, fixed);
            }
            parts.splice(2, 0, "save");
            return parts.join(" ");
        }),
    },
    {
        name: "git_flag_after_filename",
        match: gitSupportMatch((cmd) => {
            const out = cmd.output ?? "";
            return (/fatal: bad flag '(.*?)' used after filename/.test(out) ||
                /fatal: option '(.*?)' must come before non-option arguments/.test(out));
        }),
        getNewCommand: gitSupportFix((cmd) => {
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
        match: gitSupportMatch((cmd) => cmd.script.includes("help") && (cmd.output ?? "").includes(" is aliased to ")),
        getNewCommand: gitSupportFix((cmd) => {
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
        match: gitSupportMatch((cmd) => ["am", "commit", "push"].some((h) => cmd.scriptParts.includes(h))),
        getNewCommand: gitSupportFix((cmd) => {
            const hooked = ["am", "commit", "push"].find((h) => cmd.scriptParts.includes(h));
            return replaceArgument(cmd.script, hooked, `${hooked} --no-verify`);
        }),
    },
    {
        name: "git_lfs_mistype",
        match: gitSupportMatch((cmd) => cmd.script.includes("lfs") && (cmd.output ?? "").includes("Did you mean this?")),
        getNewCommand: gitSupportFix((cmd) => {
            const out = cmd.output ?? "";
            const broken = /Error: unknown command "([^"]*)" for "git-lfs"/.exec(out)?.[1] ?? "";
            const matched = getAllMatchedCommands(out, ["Did you mean", " for usage."]);
            return replaceCommand(cmd, broken, matched);
        }),
    },
    {
        name: "git_main_master",
        priority: 1200,
        match: gitSupportMatch((cmd) => {
            const out = cmd.output ?? "";
            return out.includes("'master'") || out.includes("'main'");
        }),
        getNewCommand: gitSupportFix((cmd) => (cmd.output ?? "").includes("'master'")
            ? cmd.script.replace(/master/g, "main")
            : cmd.script.replace(/main/g, "master")),
    },
    {
        name: "git_merge",
        match: gitSupportMatch((cmd) => {
            const out = cmd.output ?? "";
            return (cmd.script.includes("merge") &&
                out.includes(" - not something we can merge") &&
                out.includes("Did you mean this?"));
        }),
        getNewCommand: gitSupportFix((cmd) => {
            const out = cmd.output ?? "";
            const unknownBranch = /merge: (.+) - not something we can merge/.exec(out)?.[1] ?? "";
            const remoteBranch = /Did you mean this\?\n\t([^\n]+)/.exec(out)?.[1] ?? "";
            return replaceArgument(cmd.script, unknownBranch, remoteBranch);
        }),
    },
    {
        name: "git_merge_unrelated",
        match: gitSupportMatch((cmd) => cmd.script.includes("merge") &&
            (cmd.output ?? "").includes("fatal: refusing to merge unrelated histories")),
        getNewCommand: gitSupportFix((cmd) => `${cmd.script} --allow-unrelated-histories`),
    },
    {
        name: "git_not_command",
        match: gitSupportMatch((cmd) => {
            const out = cmd.output ?? "";
            return (out.includes(" is not a git command. See 'git --help'.") &&
                (out.includes("The most similar command") || out.includes("Did you mean")));
        }),
        getNewCommand: gitSupportFix((cmd) => {
            const out = cmd.output ?? "";
            const broken = /git: '([^']*)' is not a git command/.exec(out)?.[1] ?? "";
            const matched = getAllMatchedCommands(out, ["The most similar command", "Did you mean"]);
            return replaceCommand(cmd, broken, matched);
        }),
    },
    {
        name: "git_pull",
        match: gitSupportMatch((cmd) => cmd.script.includes("pull") && (cmd.output ?? "").includes("set-upstream")),
        getNewCommand: gitSupportFix((cmd) => {
            const lines = (cmd.output ?? "").split("\n");
            const line = (lines.at(-3) ?? "").trim();
            const branch = line.split(" ").at(-1) ?? "";
            const setUpstream = line.replace("<remote>", "origin").replace("<branch>", branch);
            return shell.and_(setUpstream, cmd.script);
        }),
    },
    {
        name: "git_pull_clone",
        match: gitSupportMatch((cmd) => {
            const out = cmd.output ?? "";
            return (out.includes("fatal: Not a git repository") &&
                out.includes("Stopping at filesystem boundary (GIT_DISCOVERY_ACROSS_FILESYSTEM not set)."));
        }),
        getNewCommand: gitSupportFix((cmd) => replaceArgument(cmd.script, "pull", "clone")),
    },
    {
        name: "git_pull_uncommitted_changes",
        match: gitSupportMatch((cmd) => {
            const out = cmd.output ?? "";
            return (cmd.script.includes("pull") &&
                (out.includes("You have unstaged changes") || out.includes("contains uncommitted changes")));
        }),
        getNewCommand: gitSupportFix(() => shell.and_("git stash", "git pull", "git stash pop")),
    },
    {
        name: "git_push",
        match: gitSupportMatch((cmd) => cmd.scriptParts.includes("push") &&
            (cmd.output ?? "").includes("git push --set-upstream")),
        getNewCommand: gitSupportFix((cmd) => {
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
            return replaceArgument(parts.join(" "), "push", `push ${rawArgs}`);
        }),
    },
    {
        name: "git_push_different_branch_names",
        match: gitSupportMatch((cmd) => cmd.script.includes("push") &&
            (cmd.output ?? "").includes("The upstream branch of your current branch does not match")),
        getNewCommand: gitSupportFix((cmd) => {
            const m = /^ +(git push [^\s]+ [^\s]+)/m.exec(cmd.output ?? "");
            return m?.[1] ?? "";
        }),
    },
    {
        name: "git_push_force",
        enabledByDefault: false,
        match: gitSupportMatch((cmd) => {
            const out = cmd.output ?? "";
            return (cmd.script.includes("push") &&
                out.includes("! [rejected]") &&
                out.includes("failed to push some refs to") &&
                out.includes("Updates were rejected because the tip of your current branch is behind"));
        }),
        getNewCommand: gitSupportFix((cmd) => replaceArgument(cmd.script, "push", "push --force-with-lease")),
    },
    {
        name: "git_push_pull",
        match: gitSupportMatch((cmd) => {
            const out = cmd.output ?? "";
            return (cmd.script.includes("push") &&
                out.includes("! [rejected]") &&
                out.includes("failed to push some refs to") &&
                (out.includes("Updates were rejected because the tip of your current branch is behind") ||
                    out.includes("Updates were rejected because the remote contains work that you do")));
        }),
        getNewCommand: gitSupportFix((cmd) => shell.and_(replaceArgument(cmd.script, "push", "pull"), cmd.script)),
    },
    {
        name: "git_push_without_commits",
        match: gitSupportMatch((cmd) => /src refspec \w+ does not match any/.test(cmd.output ?? "")),
        getNewCommand: (cmd) => shell.and_('git commit -m "Initial commit"', cmd.script),
    },
    {
        name: "git_rebase_merge_dir",
        match: gitSupportMatch((cmd) => {
            const out = cmd.output ?? "";
            return (cmd.script.includes(" rebase") &&
                out.includes("It seems that there is already a rebase-merge directory") &&
                out.includes("I wonder if you are in the middle of another rebase"));
        }),
        getNewCommand: gitSupportFix((cmd) => {
            const rmCmd = ((cmd.output ?? "").split("\n").at(-4) ?? "").trim();
            const candidates = [
                "git rebase --continue",
                "git rebase --abort",
                "git rebase --skip",
                rmCmd,
            ];
            return getCloseMatches(cmd.script, candidates, 4, 0);
        }),
    },
    {
        name: "git_rebase_no_changes",
        match: gitSupportMatch((cmd) => cmd.scriptParts.includes("rebase") &&
            cmd.scriptParts.includes("--continue") &&
            (cmd.output ?? "").includes("No changes - did you forget to use 'git add'?")),
        getNewCommand: () => "git rebase --skip",
    },
    {
        name: "git_remote_delete",
        match: gitSupportMatch((cmd) => cmd.script.includes("remote delete")),
        getNewCommand: gitSupportFix((cmd) => cmd.script.replace("delete", "remove")),
    },
    {
        name: "git_remote_seturl_add",
        match: gitSupportMatch((cmd) => cmd.script.includes("set-url") &&
            (cmd.output ?? "").includes("fatal: No such remote")),
        getNewCommand: (cmd) => replaceArgument(cmd.script, "set-url", "add"),
    },
    {
        name: "git_rm_local_modifications",
        match: gitSupportMatch((cmd) => {
            const out = cmd.output ?? "";
            return (cmd.script.includes(" rm ") &&
                out.includes("error: the following file has local modifications") &&
                out.includes("use --cached to keep the file, or -f to force removal"));
        }),
        getNewCommand: gitSupportFix(gitRmFixes),
    },
    {
        name: "git_rm_recursive",
        match: gitSupportMatch((cmd) => {
            const out = cmd.output ?? "";
            return (cmd.script.includes(" rm ") &&
                out.includes("fatal: not removing '") &&
                out.includes("' recursively without -r"));
        }),
        getNewCommand: gitSupportFix((cmd) => {
            const parts = cmd.scriptParts;
            parts.splice(parts.indexOf("rm") + 1, 0, "-r");
            return parts.join(" ");
        }),
    },
    {
        name: "git_rm_staged",
        match: gitSupportMatch((cmd) => {
            const out = cmd.output ?? "";
            return (cmd.script.includes(" rm ") &&
                out.includes("error: the following file has changes staged in the index") &&
                out.includes("use --cached to keep the file, or -f to force removal"));
        }),
        getNewCommand: gitSupportFix(gitRmFixes),
    },
    {
        name: "git_stash",
        match: gitSupportMatch((cmd) => (cmd.output ?? "").includes("or stash them")),
        getNewCommand: gitSupportFix((cmd) => shell.and_("git stash", cmd.script)),
    },
    {
        name: "git_stash_pop",
        priority: 900,
        match: gitSupportMatch((cmd) => cmd.script.includes("stash") &&
            cmd.script.includes("pop") &&
            (cmd.output ?? "").includes("Your local changes to the following files would be overwritten by merge")),
        getNewCommand: gitSupportFix(() => shell.and_("git add --update", "git stash pop", "git reset .")),
    },
    {
        name: "git_tag_force",
        match: gitSupportMatch((cmd) => cmd.scriptParts.includes("tag") && (cmd.output ?? "").includes("already exists")),
        getNewCommand: gitSupportFix((cmd) => replaceArgument(cmd.script, "tag", "tag --force")),
    },
    {
        name: "git_two_dashes",
        match: gitSupportMatch((cmd) => {
            const out = cmd.output ?? "";
            return out.includes("error: did you mean `") && out.includes("` (with two dashes ?)");
        }),
        getNewCommand: gitSupportFix((cmd) => {
            const to = (cmd.output ?? "").split("`")[1] ?? "";
            return replaceArgument(cmd.script, to.slice(1), to);
        }),
    },
    {
        name: "mercurial",
        match: forApp(["hg"], (cmd) => {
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
            parts[1] = getClosest(parts[1] ?? "", possib) ?? parts[1];
            return parts.join(" ");
        },
    },
    {
        name: "scm_correction",
        match: forApp(["git", "hg"], (cmd) => {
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