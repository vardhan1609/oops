from __future__ import annotations

import os
from pathlib import Path
from unittest.mock import patch

import pytest

from oops import Command, conf, utils


def test_default_settings_decorator(reset_settings) -> None:
    reset_settings.clear()
    reset_settings.update({"existing": "keep"})
    fn = utils.default_settings({"existing": "override", "added": "val"})(lambda _: "ok")
    assert fn(None) == "ok"
    assert reset_settings == {"existing": "keep", "added": "val"}


def test_memoize_and_disable(monkeypatch: pytest.MonkeyPatch) -> None:
    calls = 0

    @utils.memoize
    def compute(payload: dict[str, list[int]], cmd: Command) -> int:
        nonlocal calls
        calls += 1
        return sum(payload["nums"]) + len(cmd.script)

    c = Command("ls", "out")
    assert compute({"nums": [1, 2]}, c) == 5
    assert compute({"nums": [1, 2]}, c) == 5
    assert calls == 1

    monkeypatch.setattr(utils.memoize, "disabled", True)
    assert compute({"nums": [1, 2]}, c) == 5
    assert calls == 2


def test_json_cache_persists_invalidates_and_recovers(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, os_environ
) -> None:
    os_environ["XDG_CACHE_HOME"] = str(tmp_path / "xdg_cache")
    dep = tmp_path / "watched.txt"
    dep.write_text("v1", encoding="utf-8")

    cache_obj = utils.Cache()
    monkeypatch.setattr(utils, "_cache", cache_obj)
    monkeypatch.setattr(utils.cache, "disabled", False)

    calls = 0

    @utils.cache(str(dep))
    def expensive(arg: str) -> str:
        nonlocal calls
        calls += 1
        return f"{arg}:{calls}"

    assert expensive("hello") == "hello:1"
    assert expensive("hello") == "hello:1"
    assert calls == 1

    cache_file = tmp_path / "xdg_cache" / "oops" / "cache.json"
    assert cache_file.is_file()

    # Invalidate by changing mtime
    monkeypatch.setattr(cache_obj, "_get_mtime", lambda _: "999999")
    expensive.clear_cache()  # type: ignore[attr-defined]
    assert expensive("hello") == "hello:2"
    assert calls == 2

    # Corrupt JSON cache recovery (never executes code)
    cache_file.write_text("{broken json", encoding="utf-8")
    fresh_cache = utils.Cache()
    fresh_cache._init_db()
    assert fresh_cache._db == {}


def test_get_closest_and_close_matches(reset_settings) -> None:
    assert utils.get_closest("brnch", ["branch", "status"]) == "branch"
    assert utils.get_closest("xyz", ["status", "reset"]) == "status"
    assert utils.get_closest("xyz", ["status", "reset"], fallback_to_first=False) is None
    assert utils.get_closest("x", []) is None

    reset_settings.num_close_matches = 2
    assert len(utils.get_close_matches("br", ["branch", "blame", "bisect", "bundle"])) <= 2


def test_replace_argument_and_command() -> None:
    assert utils.replace_argument("apt-get instol vim", "instol", "install") == "apt-get install vim"
    assert utils.replace_argument("git brnch", "brnch", "branch") == "git branch"
    assert utils.replace_command(Command("git brnch", ""), "brnch", ["branch", "bisect"]) == [
        "git branch",
        "git bisect",
    ]


def test_get_all_matched_commands() -> None:
    stderr = "git: 'cone' is not a git command.\n\nDid you mean one of these?\n\tclone\n\trebase\n"
    assert utils.get_all_matched_commands(stderr) == ["clone", "rebase"]


def test_is_app_and_for_app(no_memoize) -> None:
    assert utils.is_app(Command("/usr/bin/git diff", ""), "git", "hub") is True
    assert utils.is_app(Command("hg diff", ""), "git", "hub") is False
    assert utils.is_app(Command("git", ""), "git", at_least=1) is False

    @utils.for_app("git")
    def match(cmd: Command) -> bool:
        return True

    assert match(Command("git status", "")) is True
    assert match(Command("ls", "")) is False


def test_get_alias_customization(os_environ) -> None:
    assert utils.get_alias() == "oops"
    conf.settings.alias = "please"
    assert utils.get_alias() == "please"
    os_environ["OOPS_ALIAS"] = "myoops"
    assert utils.get_alias() == "myoops"


def test_get_all_executables_excludes_paths_and_aliases(no_memoize, tmp_path: Path, os_environ, reset_settings) -> None:
    d1 = tmp_path / "bin1"
    d2 = tmp_path / "mnt_skip"
    d1.mkdir()
    d2.mkdir()
    (d1 / "mytool").write_text("x", encoding="utf-8")
    (d1 / "oops").write_text("x", encoding="utf-8")
    (d2 / "ignoredtool").write_text("x", encoding="utf-8")

    os_environ["PATH"] = f"{d1}{os.pathsep}{d2}"
    reset_settings.excluded_search_path_prefixes = [str(d2)]
    with patch("oops.shells.shell.get_aliases", return_value={"ll": "ls -la", "oops": "oops"}):
        exes = utils.get_all_executables()
    assert "mytool" in exes
    assert "ll" in exes
    assert "oops" not in exes
    assert "ignoredtool" not in exes


def test_get_valid_history_without_current(no_memoize) -> None:
    history = ["le cat", "oops", "ls cat", "diff x", "nocommand x", "café ô"]
    with (
        patch("oops.shells.shell.get_history", return_value=history),
        patch("oops.utils.get_alias", return_value="oops"),
        patch("oops.utils.get_all_executables", return_value=["diff", "ls", "café"]),
    ):
        result = utils.get_valid_history_without_current(Command("diff x", ""))
    assert result == ["ls cat", "café ô"]
