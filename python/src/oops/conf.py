"""Configuration loader and runtime settings store for oops."""

from __future__ import annotations

import copy
import importlib
import importlib.util
import json
import os
import sys
from pathlib import Path
from types import ModuleType
from typing import Any

from . import const

_tomllib: Any = None
for _mod_name in ("tomllib", "tomli"):
    try:
        _tomllib = importlib.import_module(_mod_name)
        break
    except ImportError:
        continue


def load_source(name: str, pathname: str, _file: Any = None) -> ModuleType:
    """Dynamically load a Python module from a file path using importlib.util."""
    rules_dir = (Path(__file__).parent / "rules").resolve()
    try:
        resolved_parent = Path(pathname).resolve().parent
        module_name = f"oops.rules.{name}" if resolved_parent == rules_dir else name
    except OSError:
        module_name = name
    spec = importlib.util.spec_from_file_location(module_name, pathname)
    if spec is None or spec.loader is None:
        raise ImportError(f"Cannot load module {name!r} from {pathname!r}")
    module = importlib.util.module_from_spec(spec)
    sys.modules[module_name] = module
    spec.loader.exec_module(module)
    if "." in module_name:
        parent_name, _, attr_name = module_name.rpartition(".")
        parent_module = sys.modules.get(parent_name)
        if parent_module is not None:
            setattr(parent_module, attr_name, module)
    return module


def _expand_rules_list(values: list[Any]) -> list[Any]:
    """Expand 'DEFAULT_RULES' sentinel token inside a rules list."""
    expanded: list[Any] = []
    for item in values:
        if item == "DEFAULT_RULES":
            expanded.extend(const.DEFAULT_RULES)
        else:
            expanded.append(item)
    return expanded


class Settings(dict[str, Any]):
    """Dictionary-backed configuration object with attribute access."""

    user_dir: Path

    def __getattr__(self, item: str) -> Any:
        return self.get(item)

    def __setattr__(self, key: str, value: Any) -> None:
        self[key] = value

    def init(self, args: Any = None) -> None:
        """Populate settings from config files, environment variables, and CLI args."""
        from .logs import exception

        self.clear()
        self.update(copy.deepcopy(const.DEFAULT_SETTINGS))
        self._setup_user_dir()
        self._init_settings_file()

        try:
            self.update(self._settings_from_file())
        except Exception:
            exception("Can't load settings from file", sys.exc_info())

        try:
            self.update(self._settings_from_env())
        except Exception:
            exception("Can't load settings from env", sys.exc_info())

        self.update(self._settings_from_args(args))

    def _get_user_dir_path(self) -> Path:
        """Resolve user configuration directory path."""
        override = os.environ.get("OOPS_CONFIG_DIR")
        if override:
            return Path(override).expanduser()

        xdg_config_home = os.environ.get("XDG_CONFIG_HOME", "~/.config")
        return Path(xdg_config_home, "oops").expanduser()

    def _setup_user_dir(self) -> None:
        """Ensure user config and custom rules directories exist."""
        user_dir = self._get_user_dir_path()
        rules_dir = user_dir / "rules"
        if not rules_dir.is_dir():
            rules_dir.mkdir(parents=True, exist_ok=True)
        self.user_dir = user_dir

    def _init_settings_file(self) -> None:
        """Create a safe default settings.json if no config file exists yet."""
        json_path = self.user_dir / "settings.json"
        toml_path = self.user_dir / "settings.toml"
        py_path = self.user_dir / "settings.py"
        if json_path.is_file() or toml_path.is_file() or py_path.is_file():
            return

        default_payload = {
            "alias": const.DEFAULT_ALIAS,
            "rules": ["DEFAULT_RULES"],
            "exclude_rules": [],
            "require_confirmation": True,
            "wait_command": 3,
            "wait_slow_command": 15,
            "no_colors": False,
            "debug": False,
            "alter_history": True,
            "num_close_matches": 3,
        }
        with json_path.open(mode="w", encoding="utf-8") as handle:
            json.dump(default_payload, handle, indent=2)
            handle.write("\n")

    def _normalize_loaded_mapping(self, raw: dict[str, Any]) -> dict[str, Any]:
        """Extract recognized keys and normalize rule sentinels."""
        result: dict[str, Any] = {}
        allowed_keys = set(const.DEFAULT_SETTINGS.keys()) | {"fixlinecmd", "fixcolcmd"}
        for key, value in raw.items():
            if key not in allowed_keys:
                continue
            if key == "rules" and isinstance(value, list):
                result[key] = _expand_rules_list(value)
            else:
                result[key] = value
        return result

    def _settings_from_file(self) -> dict[str, Any]:
        """Load settings from settings.json, settings.toml, or settings.py."""
        json_path = self.user_dir / "settings.json"
        if json_path.is_file():
            with json_path.open(mode="r", encoding="utf-8") as handle:
                data = json.load(handle)
            if isinstance(data, dict):
                return self._normalize_loaded_mapping(data)

        toml_path = self.user_dir / "settings.toml"
        if toml_path.is_file() and _tomllib is not None:
            with toml_path.open(mode="rb") as handle:
                data = _tomllib.load(handle)
            if isinstance(data, dict):
                return self._normalize_loaded_mapping(data)

        py_path = self.user_dir / "settings.py"
        if py_path.is_file():
            module = load_source("oops_user_settings", str(py_path))
            raw = {
                key: getattr(module, key)
                for key in set(const.DEFAULT_SETTINGS.keys()) | {"fixlinecmd", "fixcolcmd"}
                if hasattr(module, key)
            }
            return self._normalize_loaded_mapping(raw)

        return {}

    def _rules_from_env(self, val: str) -> list[Any]:
        """Transform colon-separated rules string from environment variable."""
        parts = [p for p in val.split(":") if p]
        if "DEFAULT_RULES" in parts:
            return const.DEFAULT_RULES + [rule for rule in parts if rule != "DEFAULT_RULES"]
        return parts

    def _priority_from_env(self, val: str) -> dict[str, int]:
        """Parse colon-separated rule=int priority pairs."""
        priorities: dict[str, int] = {}
        for part in val.split(":"):
            if "=" not in part:
                continue
            try:
                rule, priority_str = part.split("=", 1)
                priorities[rule] = int(priority_str)
            except ValueError:
                continue
        return priorities

    def _val_from_env(self, env_name: str, attr: str) -> Any:
        """Convert an environment variable string into its typed setting value."""
        val = os.environ[env_name]
        if attr in ("rules", "exclude_rules"):
            return self._rules_from_env(val)
        if attr == "priority":
            return self._priority_from_env(val)
        if attr in ("wait_command", "history_limit", "wait_slow_command", "num_close_matches"):
            return int(val)
        if attr in ("require_confirmation", "no_colors", "debug", "alter_history", "instant_mode"):
            return val.lower() == "true"
        if attr in ("slow_commands", "excluded_search_path_prefixes"):
            return [p for p in val.split(":") if p] if val else []
        return val

    def _settings_from_env(self) -> dict[str, Any]:
        """Load settings from OOPS_* environment variables."""
        resolved: dict[str, Any] = {}
        for env_name, attr in const.ENV_TO_ATTR.items():
            if env_name in os.environ:
                resolved[attr] = self._val_from_env(env_name, attr)
        return resolved

    def _settings_from_args(self, args: Any) -> dict[str, Any]:
        """Load setting overrides from parsed CLI arguments."""
        if not args:
            return {}
        from_args: dict[str, Any] = {}
        if getattr(args, "yes", False):
            from_args["require_confirmation"] = False
        if getattr(args, "debug", False):
            from_args["debug"] = True
        if getattr(args, "repeat", False):
            from_args["repeat"] = True
        return from_args


settings = Settings(copy.deepcopy(const.DEFAULT_SETTINGS))
