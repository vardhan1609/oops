"""Shared utilities, decorators, fuzzy matching, and safe JSON caching."""

from __future__ import annotations

import atexit
import json
import os
import re
import shutil
import sys
import threading
from collections.abc import Callable, Iterable
from difflib import get_close_matches as difflib_get_close_matches
from functools import wraps
from importlib.metadata import PackageNotFoundError
from importlib.metadata import version as pkg_version
from pathlib import Path
from typing import Any, TypeVar

from . import const
from .conf import settings
from .logs import exception, warn

DEVNULL = open(os.devnull, "w", encoding="utf-8")
atexit.register(DEVNULL.close)

F = TypeVar("F", bound=Callable[..., Any])


def _freeze_key(value: Any) -> Any:
    """Convert arbitrary arguments into a deterministic, hashable structural key without pickle."""
    if value is None or isinstance(value, (bool, int, float, str, bytes)):
        return (type(value).__qualname__, value)
    if isinstance(value, Path):
        return ("Path", str(value))
    if isinstance(value, (tuple, list)):
        return (type(value).__qualname__, tuple(_freeze_key(v) for v in value))
    if isinstance(value, (set, frozenset)):
        frozen = tuple(sorted((_freeze_key(v) for v in value), key=repr))
        return (type(value).__qualname__, frozen)
    if isinstance(value, dict):
        items = tuple(sorted(((_freeze_key(k), _freeze_key(v)) for k, v in value.items()), key=repr))
        return ("dict", items)
    if hasattr(value, "script") and hasattr(value, "output"):
        return ("Command", value.script, value.output)
    return ("id", id(value), repr(value))


def memoize(fn: F) -> F:
    """Thread-safe in-process memoization decorator without pickle."""
    memo: dict[Any, Any] = {}
    lock = threading.RLock()

    @wraps(fn)
    def wrapper(*args: Any, **kwargs: Any) -> Any:
        if getattr(memoize, "disabled", False):
            return fn(*args, **kwargs)
        key = (_freeze_key(args), _freeze_key(kwargs))
        with lock:
            if key not in memo:
                memo[key] = fn(*args, **kwargs)
            return memo[key]

    wrapper.clear_cache = memo.clear  # type: ignore[attr-defined]
    return wrapper  # type: ignore[return-value]


memoize.disabled = False  # type: ignore[attr-defined]


@memoize
def which(program: str | None) -> str | None:
    """Return executable path for `program` or `None`."""
    if not program:
        return None
    return shutil.which(program)


def default_settings(params: dict[str, Any]) -> Callable[[F], F]:
    """Inject default setting values before calling the decorated rule function."""

    def decorator_fn(fn: F) -> F:
        @wraps(fn)
        def wrapper(command: Any) -> Any:
            for key, value in params.items():
                settings.setdefault(key, value)
            return fn(command)

        return wrapper  # type: ignore[return-value]

    return decorator_fn


def get_closest(
    word: str,
    possibilities: Iterable[str],
    cutoff: float = 0.6,
    fallback_to_first: bool = True,
) -> str | None:
    """Return closest fuzzy match or optionally the first possibility."""
    items = list(possibilities)
    if not items:
        return None
    matches = difflib_get_close_matches(word, items, 1, cutoff)
    if matches:
        return matches[0]
    if fallback_to_first:
        return items[0]
    return None


def get_close_matches(
    word: str,
    possibilities: Iterable[str],
    n: int | None = None,
    cutoff: float = 0.6,
) -> list[str]:
    """Return up to `n` (or `settings.num_close_matches`) close matches."""
    if n is None:
        n = int(settings.get("num_close_matches") or 3)
    return difflib_get_close_matches(word, list(possibilities), n, cutoff)


def include_path_in_search(path: str) -> bool:
    """Return False if `path` matches any configured excluded PATH prefix."""
    prefixes = settings.get("excluded_search_path_prefixes") or []
    return not any(path.startswith(prefix) for prefix in prefixes)


@memoize
def get_all_executables() -> list[str]:
    """Discover all executables in PATH and non-alias shell commands."""
    from .shells import shell

    def _safe_iterdir(directory: Path) -> list[Path]:
        try:
            return list(directory.iterdir())
        except OSError:
            return []

    def _is_not_dir(entry: Path) -> bool:
        try:
            return not entry.is_dir()
        except OSError:
            return False

    active_alias = get_alias()
    blocked_names = {"oops", active_alias}

    bins = [
        exe.name
        for path in os.environ.get("PATH", "").split(os.pathsep)
        if path and include_path_in_search(path)
        for exe in _safe_iterdir(Path(path))
        if _is_not_dir(exe) and exe.name not in blocked_names
    ]
    aliases = [alias for alias in shell.get_aliases() if alias not in blocked_names]
    return bins + aliases


def replace_argument(script: str, from_: str, to: str) -> str:
    """Replace an exact CLI argument token inside `script`."""
    replaced_at_end = re.sub(f" {re.escape(from_)}$", f" {to}", script, count=1)
    if replaced_at_end != script:
        return replaced_at_end
    return script.replace(f" {from_} ", f" {to} ", 1)


def eager(fn: Callable[..., Iterable[Any]]) -> Callable[..., list[Any]]:
    """Materialize a generator function into a list."""

    @wraps(fn)
    def wrapper(*args: Any, **kwargs: Any) -> list[Any]:
        return list(fn(*args, **kwargs))

    return wrapper


@eager
def get_all_matched_commands(
    stderr: str, separator: str | list[str] = "Did you mean"
) -> Iterable[str]:
    """Extract suggested command lines appearing after `separator` lines."""
    separators = separator if isinstance(separator, list) else [separator]
    should_yield = False
    for line in stderr.split("\n"):
        if any(sep in line for sep in separators):
            should_yield = True
            continue
        if should_yield and line:
            yield line.strip()


def replace_command(command: Any, broken: str, matched: Iterable[str]) -> list[str]:
    """Generate replacement commands ordered by similarity to `broken`."""
    new_cmds = get_close_matches(broken, matched, cutoff=0.1)
    return [replace_argument(command.script, broken, new_cmd.strip()) for new_cmd in new_cmds]


@memoize
def is_app(command: Any, *app_names: str, at_least: int = 0) -> bool:
    """Return True when `command` invokes one of `app_names` and has > `at_least` parts."""
    if len(command.script_parts) > at_least:
        return os.path.basename(command.script_parts[0]) in app_names
    return False


def for_app(*app_names: str, at_least: int = 0) -> Callable[[F], F]:
    """Decorator gating a rule matcher to specific application executable names."""

    def decorator_fn(fn: F) -> F:
        @wraps(fn)
        def wrapper(command: Any) -> Any:
            if is_app(command, *app_names, at_least=at_least):
                return fn(command)
            return False

        return wrapper  # type: ignore[return-value]

    return decorator_fn


class Cache:
    """Safe JSON-backed file cache with file mtime ETag invalidation."""

    def __init__(self) -> None:
        self._db: dict[str, dict[str, Any]] | None = None
        self._cache_file: Path | None = None
        self._dirty = False
        self._lock = threading.RLock()
        self._atexit_registered = False

    def _get_cache_dir(self) -> Path:
        default_cache = Path("~/.cache").expanduser()
        cache_root = Path(os.getenv("XDG_CACHE_HOME", str(default_cache))).expanduser()
        target_dir = cache_root / "oops"
        target_dir.mkdir(parents=True, exist_ok=True)
        return target_dir

    def _init_db(self) -> None:
        try:
            self._setup_db()
        except Exception:
            exception("Unable to init cache", sys.exc_info())
            self._db = {}

    def _setup_db(self) -> None:
        cache_dir = self._get_cache_dir()
        self._cache_file = cache_dir / "cache.json"
        if self._cache_file.is_file():
            try:
                raw = self._cache_file.read_text(encoding="utf-8")
                loaded = json.loads(raw)
                if isinstance(loaded, dict):
                    self._db = loaded
                else:
                    raise ValueError("Invalid cache payload")
            except (OSError, ValueError):
                warn("Removing possibly out-dated or corrupted cache")
                try:
                    self._cache_file.unlink(missing_ok=True)
                except OSError:
                    pass
                self._db = {}
        else:
            self._db = {}

        if not self._atexit_registered:
            atexit.register(self.flush)
            self._atexit_registered = True

    def flush(self) -> None:
        """Persist dirty cache entries safely as JSON."""
        with self._lock:
            if not self._dirty or self._db is None or self._cache_file is None:
                return
            try:
                self._cache_file.parent.mkdir(parents=True, exist_ok=True)
                tmp_path = self._cache_file.with_suffix(".tmp")
                tmp_path.write_text(json.dumps(self._db), encoding="utf-8")
                tmp_path.replace(self._cache_file)
                self._dirty = False
            except OSError:
                pass

    def _get_mtime(self, path: str) -> str:
        try:
            return str(os.path.getmtime(path))
        except OSError:
            return "0"

    def _get_key(
        self,
        fn: Callable[..., Any],
        depends_on: list[str],
        args: tuple[Any, ...],
        kwargs: dict[str, Any],
    ) -> str:
        payload = [
            getattr(fn, "__module__", ""),
            getattr(fn, "__qualname__", getattr(fn, "__name__", repr(fn))),
            depends_on,
            repr(_freeze_key(args)),
            repr(_freeze_key(kwargs)),
        ]
        return json.dumps(payload, sort_keys=True)

    def get_value(
        self,
        fn: Callable[..., Any],
        depends_on: tuple[str | None, ...],
        args: tuple[Any, ...],
        kwargs: dict[str, Any],
    ) -> Any:
        with self._lock:
            if self._db is None:
                self._init_db()
            assert self._db is not None

            resolved_deps = [
                Path(name).expanduser().resolve().as_posix()
                for name in depends_on
                if name
            ]
            key = self._get_key(fn, resolved_deps, args, kwargs)
            etag = ".".join(self._get_mtime(path) for path in resolved_deps)

            cached = self._db.get(key)
            if isinstance(cached, dict) and cached.get("etag") == etag:
                return cached.get("value")

            value = fn(*args, **kwargs)
            try:
                json.dumps(value)
                self._db[key] = {"etag": etag, "value": value}
                self._dirty = True
                self.flush()
            except TypeError:
                pass
            return value


_cache = Cache()


def cache(*depends_on: str | None) -> Callable[[F], F]:
    """Cache function return value in JSON disk cache invalidated by `depends_on` mtimes."""

    def cache_decorator(fn: F) -> F:
        @memoize
        @wraps(fn)
        def wrapper(*args: Any, **kwargs: Any) -> Any:
            if getattr(cache, "disabled", False):
                return fn(*args, **kwargs)
            return _cache.get_value(fn, depends_on, args, kwargs)

        return wrapper  # type: ignore[return-value]

    return cache_decorator


cache.disabled = False  # type: ignore[attr-defined]


def get_installation_version() -> str:
    """Return installed `oops-fix` / `oops` distribution version."""
    for dist_name in ("oops-fix", "oops"):
        try:
            return pkg_version(dist_name)
        except PackageNotFoundError:
            continue
    from . import __version__

    return __version__


def get_alias() -> str:
    """Return active command alias (customizable via OOPS_ALIAS or settings.alias)."""
    return (
        os.environ.get("OOPS_ALIAS")
        or str(settings.get("alias") or const.DEFAULT_ALIAS)
    )


@memoize
def get_valid_history_without_current(command: Any) -> list[str]:
    """Return shell history lines omitting the alias invocations and current failed script."""

    def _not_corrected(history: list[str], active_alias: str) -> Iterable[str]:
        previous: str | None = None
        for line in history:
            if previous is not None and line != active_alias:
                yield previous
            previous = line
        if history:
            yield history[-1]

    from .shells import shell

    history = shell.get_history()
    active_alias = get_alias()
    executables = set(get_all_executables()).union(shell.get_builtin_commands())

    return [
        line
        for line in _not_corrected(history, active_alias)
        if not line.startswith(active_alias)
        and line != command.script
        and line.split(" ")[0] in executables
    ]


def format_raw_script(raw_script: Iterable[str]) -> str:
    """Join raw command token parts into a normalized script string."""
    return " ".join(raw_script).lstrip()
