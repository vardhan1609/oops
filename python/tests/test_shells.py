from __future__ import annotations

from pathlib import Path
from unittest.mock import Mock, patch

import pytest

from oops.shells import Bash, Fish, Generic, Powershell, Tcsh, Zsh


@pytest.mark.usefixtures("no_memoize", "no_cache")
class TestShells:
    def test_generic_split_quote_and_combinators(self) -> None:
        sh = Generic()
        assert sh.and_("a", "b") == "a && b"
        assert sh.or_("a", "b") == "a || b"
        assert sh.split_command("git commit -m 'hello world'") == ["git", "commit", "-m", "hello world"]
        assert sh.split_command("echo 'unclosed") == ["echo", "'unclosed"]
        assert sh.quote("a b") == "'a b'"
        assert "OOPS_ALIAS=oops" in sh.app_alias("oops")

    def test_bash_alias_customization_and_aliases(self, os_environ) -> None:
        sh = Bash()
        alias_default = sh.app_alias("oops")
        alias_custom = sh.app_alias("myfix")
        assert "function oops ()" in alias_default
        assert "OOPS_ALIAS=oops" in alias_default
        assert "function myfix ()" in alias_custom
        assert "OOPS_ALIAS=myfix" in alias_custom
        assert "OOPS_ARGUMENT_PLACEHOLDER" in alias_custom

        os_environ["OOPS_SHELL_ALIASES"] = "alias ll='ls -la'\nalias gs=\"git status\"\n"
        assert sh.get_aliases() == {"ll": "ls -la", "gs": "git status"}
        assert sh.from_shell("ll") == "ls -la"

        os_environ["OOPS_INSTANT_MODE"] = "true"
        assert "PS1=" in sh.instant_mode_alias("oops")
        os_environ["OOPS_INSTANT_MODE"] = "false"
        assert "oops --shell-logger" in sh.instant_mode_alias("oops")

    def test_zsh_alias_and_history_parsing(self) -> None:
        sh = Zsh()
        assert "oops () {" in sh.app_alias("oops")
        assert "OOPS_SHELL=zsh" in sh.app_alias("oops")
        assert sh._script_from_history(": 1700000000:0;git status") == "git status"
        assert sh._script_from_history("malformed") == ""
        assert sh.how_to_configure().content == "eval $(oops --alias)"

    def test_fish_alias_history_and_combinators(self, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
        sh = Fish()
        assert sh.and_("a", "b") == "a; and b"
        assert sh.or_("a", "b") == "a; or b"
        assert "function myoops" in sh.app_alias("myoops")
        assert sh._script_from_history("- cmd: ls -la") == "ls -la"
        assert sh.how_to_configure().content == "oops --alias | source"

        hist_file = tmp_path / "fish_history"
        hist_file.write_text("", encoding="utf-8")
        monkeypatch.setattr(sh, "_get_history_file_name", lambda: str(hist_file))
        sh.put_to_history("git status")
        assert "- cmd: git status" in hist_file.read_text(encoding="utf-8")

    def test_powershell_alias_and_version(self) -> None:
        sh = Powershell()
        assert sh.and_("ls", "cd") == "(ls) -and (cd)"
        assert "function oops {" in sh.app_alias("oops")
        assert "function fix {" in sh.app_alias("fix")
        assert "$env:OOPS_ALIAS = 'fix'" in sh.app_alias("fix")
        assert not sh.how_to_configure().can_configure_automatically

        mock_proc = Mock()
        mock_proc.stdout.read.side_effect = [
            b"Major  Minor  Build  Revision\n-----  -----  -----  --------\n5      1      17763  316     \n"
        ]
        with patch("oops.shells.powershell.Popen", return_value=mock_proc):
            assert sh.info() == "PowerShell 5.1.17763.316"

    def test_tcsh_alias_and_history_format(self) -> None:
        sh = Tcsh()
        assert "setenv OOPS_SHELL tcsh" in sh.app_alias("oops")
        assert sh._parse_alias("ll\tls -la") == ("ll", "ls -la")
        assert "#+" in sh._get_history_line("pwd")
        assert sh.how_to_configure().content == "eval `oops --alias`"
