# oops (Python Package)

> Magnificent, cross-platform console command corrector for Python 3.10+, with customizable `oops` default alias, 178 built-in rules (including Homebrew, Chocolatey, ROS/ROS 2, and Terraform), async execution support, and hardened security.

## Installation

```bash
pip install oops-fix
```

Optional terminal screen emulation extra for experimental instant mode:

```bash
pip install "oops-fix[instant]"
```

Or via Homebrew / Chocolatey:

```bash
brew tap vardhan1609/tap && brew install oops
choco install oops-fix
```

## Quick Start

Add the alias to your shell configuration (defaults to `oops`, customizable to any name):

```bash
# Bash / Zsh (default `oops`)
eval "$(oops --alias)"

# Custom alias name (e.g., `fix` or `please`)
eval "$(oops --alias fix)"

# Fish
oops --alias | source

# PowerShell ($PROFILE)
iex "$(oops --alias)"
```

## Programmatic Sync & Async API

```python
import asyncio
from oops import Command, Corrector, AsyncCorrector, settings

settings.init()
cmd = Command(script="git brnch", output="git: 'brnch' is not a git command.\n\nDid you mean this?\n\tbranch")

# Synchronous
fixes = Corrector().get_corrected_commands(cmd)
print(fixes[0].script)  # "git branch"

# Asynchronous
async def main():
    async_fixes = await AsyncCorrector().get_corrected_commands(cmd)
    print(async_fixes[0].script)

asyncio.run(main())
```

## Configuration

Configured via `~/.config/oops/settings.json`, `settings.toml`, `settings.py`, or environment variables (`OOPS_ALIAS`, `OOPS_RULES`, `OOPS_EXCLUDE_RULES`, `OOPS_REQUIRE_CONFIRMATION`, etc.).

## Funding

- GitHub Sponsors: [https://github.com/sponsors/vardhan1609](https://github.com/sponsors/vardhan1609)
- Buy Me a Coffee: [https://buymeacoffee.com/vardhanvangaveti](https://buymeacoffee.com/vardhanvangaveti)
