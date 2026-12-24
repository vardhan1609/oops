from __future__ import annotations

from pathlib import Path
from unittest.mock import Mock, patch

import pytest

from oops.entrypoints import alias, fix_command, main, not_configured
from oops.shells.generic import ShellConfiguration


class TestEntrypoints:
    def test_main_routes_version_help_and_alias(self, capsys: pytest.CaptureFixture[str]) -> None:
        main.main(["oops", "--version"])
        assert "oops 1.0.0 using Python" in capsys.readouterr().err

        main.main(["oops", "--help"])
        assert "show this help message" in capsys.readouterr().err

        main.main(["oops", "--alias", "myfix"])
        out = capsys.readouterr().out
        assert "myfix" in out

    def test_alias_instant_mode_check(self, capsys: pytest.CaptureFixture[str]) -> None:
        args = Mock(alias="oops", enable_experimental_instant_mode=True)
        shell_mock = Mock(app_alias=lambda n: f"app:{n}", instant_mode_alias=lambda n: f"inst:{n}")
        with (
            patch("oops.entrypoints.alias.shell", shell_mock),
            patch("oops.entrypoints.alias.which", return_value="/usr/bin/script"),
        ):
            assert alias._get_alias(args) == "inst:oops"

        with (
            patch("oops.entrypoints.alias.shell", shell_mock),
            patch("oops.entrypoints.alias.which", return_value=None),
        ):
            assert alias._get_alias(args) == "app:oops"
            assert "Instant mode requires `script` app" in capsys.readouterr().err

    def test_get_raw_command_from_history(self, os_environ) -> None:
        os_environ["OOPS_HISTORY"] = "git br\noops\nls\noop"
        with patch("oops.entrypoints.fix_command.get_all_executables", return_value=["ls", "git"]):
            assert fix_command._get_raw_command(Mock(force_command=None, command=[])) == ["ls"]

        os_environ["OOPS_HISTORY"] = "git br\noops"
        with patch("oops.entrypoints.fix_command.get_all_executables", return_value=["git"]):
            assert fix_command._get_raw_command(Mock(force_command=None, command=[])) == ["git br"]

    def test_not_configured_first_and_second_run(self, tmp_path: Path, capsys: pytest.CaptureFixture[str]) -> None:
        tracker = tmp_path / "tracker.json"
        shellrc = tmp_path / ".bashrc"
        shellrc.write_text("# existing\n", encoding="utf-8")

        shell_mock = Mock()
        shell_mock.get_history.return_value = ["oops"]
        shell_mock.how_to_configure.return_value = ShellConfiguration(
            content='eval "$(oops --alias)"',
            path=str(shellrc),
            reload="source ~/.bashrc",
            can_configure_automatically=True,
        )

        with (
            patch("oops.entrypoints.not_configured._get_not_configured_usage_tracker_path", return_value=tracker),
            patch("oops.entrypoints.not_configured._get_shell_pid", return_value=4242),
            patch("oops.entrypoints.not_configured.shell", shell_mock),
        ):
            not_configured.main()
            assert tracker.is_file()
            assert "alias isn't configured" in capsys.readouterr().out

            not_configured.main()
            assert "configured successfully" in capsys.readouterr().out
            assert 'eval "$(oops --alias)"' in shellrc.read_text(encoding="utf-8")

            not_configured.main()
            assert "already configured" in capsys.readouterr().out

    def test_shell_logger_windows_graceful_message(self, capsys: pytest.CaptureFixture[str]) -> None:
        with patch.dict("sys.modules", {"oops.entrypoints.shell_logger": None}):
            main.main(["oops", "-l", "out.log"])
        assert "Shell logger supports only Linux and macOS" in capsys.readouterr().err
