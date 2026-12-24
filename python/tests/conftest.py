from __future__ import annotations

import copy
import os
import sys
from pathlib import Path

import pytest

SRC_DIR = str(Path(__file__).resolve().parent.parent / "src")
if SRC_DIR not in sys.path:
    sys.path.insert(0, SRC_DIR)

from oops import conf, const, shells, utils  # noqa: E402

shells.shell = shells.Generic()


@pytest.fixture
def no_memoize(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(utils.memoize, "disabled", True)


@pytest.fixture(autouse=True)
def reset_settings(tmp_path: Path):
    def _reset() -> None:
        conf.settings.clear()
        conf.settings.update(copy.deepcopy(const.DEFAULT_SETTINGS))

    _reset()
    conf.settings.user_dir = tmp_path / ".config" / "oops"
    yield conf.settings
    _reset()


@pytest.fixture
def no_colors(reset_settings: conf.Settings) -> None:
    reset_settings.no_colors = True


@pytest.fixture(autouse=True)
def no_cache(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(utils.cache, "disabled", True)


@pytest.fixture(autouse=True)
def os_environ(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> dict[str, str]:
    fake_home = tmp_path / "home"
    fake_home.mkdir(parents=True, exist_ok=True)
    env: dict[str, str] = {
        "PATH": os.environ.get("PATH", ""),
        "HOME": str(fake_home),
        "USERPROFILE": str(fake_home),
    }
    for key in ("ComSpec", "SystemRoot", "SYSTEMROOT", "WINDIR"):
        if key in os.environ:
            env[key] = os.environ[key]
    monkeypatch.setattr(os, "environ", env)
    return env
