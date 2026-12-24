# Changelog

## 1.0.0

- Modern Python 3.10+ implementation with `src/` layout, PEP 621 `pyproject.toml`, full type annotations, and `asyncio` APIs (`AsyncCorrector`, `get_corrected_commands_async`, `Command.from_raw_script_async`).
- Customizable default command and alias (`oops` by default; customizable via `oops --alias <name>`, `OOPS_ALIAS`, and `settings.alias`).
- Security and reliability design:
  - Safe JSON cache (`cache.json`) instead of binary serialization.
  - Canonical containment checks in `dirty_untar` and `dirty_unzip`.
  - Path validation and line bounds checks in `ssh_known_hosts`.
  - Pure Python 3.10+ standard library integrations (`importlib.util`, `shutil.which`, native console UTF-8).
  - Immutable `Command` instances and unpacked rule environment checks (`pacman_invalid_option`).
- Declarative `settings.json` / `settings.toml` support alongside `settings.py`, plus `specific.choco`, `specific.ros`, and cross-platform Homebrew prefix detection.
- Full support across 178 bundled rules (including ROS/ROS 2 & Terraform), 6 shell integrations, and 3 output readers.
