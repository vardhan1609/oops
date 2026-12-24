from __future__ import annotations

import json
from pathlib import Path
from unittest.mock import Mock

import pytest

from oops import Parser, conf, const


class TestSettings:
    def test_defaults_and_init_creates_json(self, tmp_path: Path, os_environ) -> None:
        os_environ["OOPS_CONFIG_DIR"] = str(tmp_path / "cfg")
        conf.settings.init()
        assert conf.settings.alias == "oops"
        assert conf.settings.rules == const.DEFAULT_RULES
        assert conf.settings.require_confirmation is True
        assert (tmp_path / "cfg" / "settings.json").is_file()
        assert (tmp_path / "cfg" / "rules").is_dir()

    def test_settings_from_json_and_toml(self, tmp_path: Path, os_environ) -> None:
        cfg_dir = tmp_path / "cfg"
        cfg_dir.mkdir(parents=True)
        os_environ["OOPS_CONFIG_DIR"] = str(cfg_dir)

        (cfg_dir / "settings.json").write_text(
            json.dumps(
                {
                    "alias": "fix",
                    "rules": ["DEFAULT_RULES", "rm_root"],
                    "exclude_rules": ["git_push"],
                    "wait_command": 10,
                    "no_colors": True,
                    "priority": {"sudo": 50},
                }
            ),
            encoding="utf-8",
        )
        conf.settings.init()
        assert conf.settings.alias == "fix"
        assert conf.settings.rules == const.DEFAULT_RULES + ["rm_root"]
        assert conf.settings.exclude_rules == ["git_push"]
        assert conf.settings.wait_command == 10
        assert conf.settings.no_colors is True
        assert conf.settings.priority == {"sudo": 50}

        (cfg_dir / "settings.json").unlink()
        (cfg_dir / "settings.toml").write_text(
            'alias = "please"\nwait_command = 7\nrequire_confirmation = false\n',
            encoding="utf-8",
        )
        conf.settings.init()
        assert conf.settings.alias == "please"
        assert conf.settings.wait_command == 7
        assert conf.settings.require_confirmation is False

    def test_settings_from_python_file(self, tmp_path: Path, os_environ) -> None:
        cfg_dir = tmp_path / "cfg"
        cfg_dir.mkdir(parents=True)
        os_environ["OOPS_CONFIG_DIR"] = str(cfg_dir)
        (cfg_dir / "settings.py").write_text(
            "alias = 'myoops'\nrules = ['sudo']\nnum_close_matches = 5\n",
            encoding="utf-8",
        )
        conf.settings.init()
        assert conf.settings.alias == "myoops"
        assert conf.settings.rules == ["sudo"]
        assert conf.settings.num_close_matches == 5

    def test_settings_from_env_overrides_file(self, tmp_path: Path, os_environ) -> None:
        cfg_dir = tmp_path / "cfg"
        cfg_dir.mkdir(parents=True)
        (cfg_dir / "settings.json").write_text(
            json.dumps({"alias": "file_oops", "wait_command": 99}),
            encoding="utf-8",
        )
        os_environ["OOPS_CONFIG_DIR"] = str(cfg_dir)
        os_environ.update(
            {
                "OOPS_ALIAS": "custom_oops",
                "OOPS_WAIT_COMMAND": "12",
                "OOPS_RULES": "DEFAULT_RULES:bash:lisp",
                "OOPS_PRIORITY": "bash=10:broken=bad:vim=20",
                "OOPS_REQUIRE_CONFIRMATION": "false",
                "OOPS_NO_COLORS": "true",
                "OOPS_SLOW_COMMANDS": "lein:gradle",
                "OOPS_EXCLUDED_SEARCH_PATH_PREFIXES": "/mnt/:/media/",
            }
        )
        conf.settings.init()
        assert conf.settings.alias == "custom_oops"
        assert conf.settings.wait_command == 12
        assert conf.settings.rules == const.DEFAULT_RULES + ["bash", "lisp"]
        assert conf.settings.priority == {"bash": 10, "vim": 20}
        assert conf.settings.require_confirmation is False
        assert conf.settings.no_colors is True
        assert conf.settings.slow_commands == ["lein", "gradle"]
        assert conf.settings.excluded_search_path_prefixes == ["/mnt/", "/media/"]

    def test_settings_from_cli_args(self, tmp_path: Path, os_environ) -> None:
        os_environ["OOPS_CONFIG_DIR"] = str(tmp_path / "cfg")
        conf.settings.init(Mock(yes=True, debug=True, repeat=True))
        assert conf.settings.require_confirmation is False
        assert conf.settings.debug is True
        assert conf.settings.repeat is True


class TestParser:
    @pytest.mark.parametrize(
        "argv, expected",
        [
            (["oops"], {"alias": None, "command": [], "yes": False}),
            (["oops", "-a"], {"alias": "oops"}),
            (["oops", "-a", "fix"], {"alias": "fix"}),
            (["oops", "--alias", "--enable-experimental-instant-mode"], {"alias": "oops", "enable_experimental_instant_mode": True}),
            (["oops", "git", "branch", "-a", const.ARGUMENT_PLACEHOLDER, "-y", "-d"], {"command": ["git", "branch", "-a"], "yes": True, "debug": True}),
            (["oops", "git", "branch", "-a", const.ARGUMENT_PLACEHOLDER, "-r"], {"command": ["git", "branch", "-a"], "repeat": True}),
            (["oops", const.ARGUMENT_PLACEHOLDER, "-v"], {"version": True}),
            (["oops", const.ARGUMENT_PLACEHOLDER, "--help"], {"help": True}),
            (["oops", "-l", "/tmp/oops.log"], {"shell_logger": "/tmp/oops.log"}),
            (["oops", "sl"], {"command": ["sl"]}),
        ],
    )
    def test_parse(self, argv: list[str], expected: dict[str, object]) -> None:
        parsed = vars(Parser().parse(argv))
        for k, v in expected.items():
            assert parsed[k] == v

    def test_yes_and_repeat_mutually_exclusive(self) -> None:
        with pytest.raises(SystemExit):
            Parser().parse(["oops", "-y", "-r", "ls"])
