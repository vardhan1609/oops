# oops (JavaScript / TypeScript)

Magnificent cross-platform app that corrects your previous console command (`oops` alias by default, customizable via `--alias` or `OOPS_ALIAS`).

Zero third-party runtime dependencies. Supports **Node.js (>=18)** (ESM & CommonJS), **TypeScript**, and **browser/sandboxed JS runtimes** via the dependency-free `oops-fix/browser` subpath export.

## Features

- **178 bundled correction rules** covering `git`, `hg`, `apt`, `brew`, `choco`, `dnf`, `pacman`, `yum`, `npm`, `yarn`, `pip`, `cargo`, `go`, `docker`, `ros2`/`colcon`, `terraform`, coreutils, and keyboard layouts (`switch_lang`).
- **Customizable default alias**: Defaults to `oops`, with custom alias support (`oops --alias fix` or `OOPS_ALIAS=fix`).
- **6 shell integrations**: Bash, Zsh, Fish, PowerShell (`pwsh`), and tcsh/csh.
- **Sync & Async engines**: `Corrector` / `getCorrectedCommands` and `AsyncCorrector` / `getCorrectedCommandsAsync`.
- **Browser-safe core**: Import `oops-fix/browser` with zero `node:*` imports using `BrowserRuntimeAdapter` or your own `RuntimeAdapter`.
- **Security hardened**: JSON-only disk cache (`cache.json`), archive extraction containment checks in `dirty_untar`/`dirty_unzip`, `known_hosts` target validation in `ssh_known_hosts`, and zero `eval` / `new Function`.

## Installation

### Local / Global npm install

```bash
npm install oops-fix
# Or install globally for the CLI
npm install -g oops-fix
```

### Shell Setup

Add the alias snippet for your shell (defaults to `oops`):

- **Bash / Zsh** (`~/.bashrc` or `~/.zshrc`):

  ```bash
  eval "$(oops --alias)"
  # Or customize the command name:
  eval "$(oops --alias fk)"
  ```

- **Fish** (`~/.config/fish/config.fish`):

  ```fish
  oops --alias | source
  ```

- **PowerShell** (`$PROFILE`):

  ```powershell
  iex "$(oops --alias)"
  ```

## Quick Start (TypeScript / JavaScript)

### Node.js ESM

```ts
import { Command, Corrector, AsyncCorrector } from "oops-fix";

const cmd = new Command("git brnch", "git: 'brnch' is not a git command.\nThe most similar command is\n\tbranch");

// Synchronous correction
const corrector = new Corrector();
const fixes = corrector.getCorrectedCommands(cmd);
console.log(fixes.map((f) => f.script)); // ["git branch"]

// Asynchronous correction
const asyncCorrector = new AsyncCorrector();
const asyncFixes = await asyncCorrector.getCorrectedCommands(cmd);
console.log(asyncFixes[0]?.script);
```

### Browser / Virtual Runtime (`oops-fix/browser`)

```ts
import {
  BrowserRuntimeAdapter,
  Command,
  Corrector,
  setRuntime,
} from "oops-fix/browser";

setRuntime(new BrowserRuntimeAdapter({ LANG: "en_US.UTF-8" }));

const corrector = new Corrector();
const fixes = corrector.getCorrectedCommands(
  new Command("cd..", "cd..: command not found"),
);
console.log(fixes[0]?.script); // "cd .."
```

### Rules Only (`oops-fix/rules`)

```ts
import { BUNDLED_RULE_DEFINITIONS, BUNDLED_RULE_NAMES } from "oops-fix/rules";

console.log(BUNDLED_RULE_NAMES.length); // 178
```

## Public API Summary

- **Classes**: `Command`, `CorrectedCommand`, `Rule`, `Corrector`, `AsyncCorrector`, `Parser`, `Settings`, `Cache`, `CommandSelector`, `NodeRuntimeAdapter`, `BrowserRuntimeAdapter`, `SequenceMatcher`
- **Functions**: `getCorrectedCommands`, `getCorrectedCommandsAsync`, `getRules`, `organizeCommands`, `registerCustomRules`, `runCli`, `printAlias`, `fixCommand`, `selectCommand`, `mapKeyToAction`, `setRuntime`, `getRuntime`, `setShell`, `detectShell`, `getAlias`, `getClosest`, `getCloseMatches`, `replaceArgument`, `replaceCommand`, `memoize`, `cache`
- **Errors**: `OopsError`, `EmptyCommandError`, `NoRuleMatchedError`, `ConfigurationError`, `RuleLoadError`, `ShellError`, `OutputReaderError`, `ScriptNotInLogError`, `UnsupportedPlatformError`

## Configuration & Environment Variables

| Variable | Purpose |
| --- | --- |
| `OOPS_ALIAS` | Shell trigger alias name (default: `oops`) |
| `OOPS_SHELL` | Override shell detection (`bash`, `zsh`, `fish`, `powershell`, `tcsh`) |
| `OOPS_CONFIG_DIR` | Override configuration directory (default: `~/.config/oops`) |
| `OOPS_RULES` | Colon/semicolon-separated enabled rules |
| `OOPS_EXCLUDE_RULES` | Excluded rule names |
| `OOPS_REQUIRE_CONFIRMATION` | Prompt before executing fix (`true`/`false`) |
| `OOPS_WAIT_COMMAND` | Timeout in seconds when re-running command |

## Development

```bash
npm install
npm run typecheck
npm run lint
npm test
npm run build
```

## Funding

Support ongoing maintenance via GitHub Sponsors ([https://github.com/sponsors/vardhan1609](https://github.com/sponsors/vardhan1609)), Buy Me a Coffee ([https://buymeacoffee.com/vardhanvangaveti](https://buymeacoffee.com/vardhanvangaveti)), or run `npm fund oops-fix`.

## License

MIT — see [LICENSE](LICENSE).
