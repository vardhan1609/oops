# oops

> **Magnificent cross-platform CLI & library that corrects your previous console command (`oops` by default, fully customizable).**

Cross-platform CLI & library that fixes your previous console command across **all 178 built-in rules** (including **ROS / ROS 2 Humble** & **Terraform** rules), **Python 3.10–3.13** (`PyPI`), **TypeScript / JavaScript** (`npm`, ESM + CommonJS + Browser-safe core), **Homebrew**, and **Chocolatey**.

---

## Highlights

- **Customizable default `oops` command**: Trigger via `oops`, or customize with `oops --alias <name>`, `OOPS_ALIAS`, or `settings.alias`.
- **Two production packages with API parity**:
  - **Python (`python/`)**: `pyproject.toml`, `src/` layout, sync & async (`Corrector` / `AsyncCorrector`), Python 3.10–3.13 native on Linux, macOS, and Windows.
  - **TypeScript / JavaScript (`javascript/`)**: Zero runtime dependencies, strict ESM + CJS + `.d.ts`, plus dependency-free `oops/browser` export.
- **Native System Distribution**:
  - **Homebrew**: [packaging/homebrew/oops.rb](packaging/homebrew/oops.rb)
  - **Chocolatey**: [packaging/chocolatey/oops.nuspec](packaging/chocolatey/oops.nuspec)
- **All 178 Bundled Rules + 6 Shells + 11 Specific Helpers**: Git/Hg/SCM (46), Package Managers including Homebrew & Chocolatey (32), Dev/Cloud/ROS2/Terraform CLIs (49), Shell/Coreutils/Layouts (51).
- **Security Hardened**:
  - JSON disk cache (`~/.cache/oops/cache.json`) replacing `pickle`/`shelve`.
  - Canonical containment checks blocking sibling-prefix path traversal in `dirty_untar` and `dirty_unzip`.
  - Target validation and line bounds checks in `ssh_known_hosts`.
  - Safe declarative `settings.json` / `settings.toml` support + zero `eval`/`new Function` in TypeScript.

---

## Quick Install

```bash
# PyPI (Python 3.10+) -> provides the `oops` CLI
pip install oops-fix

# npm (Node.js 18+ & Browser) -> provides the `oops` CLI
npm install -g oops-fix

# Homebrew (macOS / Linux)
brew tap vardhan1609/tap && brew install oops

# Chocolatey (Windows)
choco install oops-fix
```

Initialize in your shell (`~/.bashrc`, `~/.zshrc`, Fish, or PowerShell `$PROFILE`):

```bash
# Default `oops` alias
eval "$(oops --alias)"

# Custom alias name (e.g., `fix`)
export OOPS_ALIAS=fix
eval "$(oops --alias fix)"
```

---

## Cross-Language API Parity Summary

| Capability | Python API (`oops`) | JavaScript / TypeScript API (`oops`) | Status |
| --- | --- | --- | --- |
| Sync & async engines | `Corrector`, `AsyncCorrector` | `Corrector`, `AsyncCorrector` | Complete |
| Top-level entrypoints | `get_corrected_commands`, `get_corrected_commands_async` | `getCorrectedCommands`, `getCorrectedCommandsAsync` | Complete |
| Core models | `Command`, `CorrectedCommand`, `Rule` | `Command`, `CorrectedCommand`, `Rule` | Complete |
| Bundled rules | 178 rules (`oops.rules`) | 178 rules (`oops-fix/rules`) | Complete |
| Shells (Bash/Zsh/Fish/PS/tcsh) | `oops.shells.*` | `oops-fix` shells + `setShell`, `detectShell` | Complete |
| Config & CLI parser | `Settings`, `settings`, `Parser` | `Settings`, `settings`, `Parser` | Complete |
| Fuzzy matcher (Ratcliff-Obershelp) | `difflib` / `get_closest` | `SequenceMatcher` / `getClosest` | Complete |
| Exception hierarchy | `OopsError` subclasses | `OopsError` subclasses | Complete |
| Browser / sandbox core | Pure-Python portability | `oops-fix/browser` (`BrowserRuntimeAdapter`) | Complete |
| Package managers | PyPI + Homebrew + Chocolatey | npm (`ESM` / `CJS` / `browser`) | Complete |

---

## Repository Structure

```text
oops/
├── python/                    # PyPI package (src/ layout, pyproject.toml, pytest suite)
├── javascript/                # npm package (TS-first, ESM/CJS/browser/rules, Vitest suite)
├── packaging/                 # Homebrew Formula (.rb) & Chocolatey manifests (.nuspec/.ps1)
├── tests/parity/              # Shared 178-rule cross-language parity fixtures
└── .github/workflows/         # CI/CD workflows (Python, JS, Homebrew/Choco, Release)
```

---

## Documentation & Reports

- [Python Package Guide](python/README.md) &bull; [JavaScript/TypeScript Package Guide](javascript/README.md)
- [Homebrew Formula](packaging/homebrew/oops.rb) &bull; [Chocolatey Manifest](packaging/chocolatey/oops.nuspec)

## Support & Funding

- **GitHub Sponsors**: [https://github.com/sponsors/vardhan1609](https://github.com/sponsors/vardhan1609)
- **Buy Me a Coffee**: [https://buymeacoffee.com/vardhanvangaveti](https://buymeacoffee.com/vardhanvangaveti)
- **npm funding**: `npm fund oops-fix`

## License

MIT
