from __future__ import annotations

from itertools import islice
from unittest.mock import patch

import pytest

from oops import CorrectedCommand, const, logs, ui


def test_logs_color_and_debug(capsys: pytest.CaptureFixture[str], reset_settings) -> None:
    reset_settings.no_colors = False
    assert logs.color("red") == "red"
    reset_settings.no_colors = True
    assert logs.color("red") == ""

    reset_settings.debug = False
    logs.debug("hidden")
    assert capsys.readouterr().err == ""

    reset_settings.debug = True
    logs.debug("visible")
    assert capsys.readouterr().err == "DEBUG: visible\n"


def test_read_actions() -> None:
    keys = iter(["\n", "\r", "x", const.KEY_UP, "k", const.KEY_DOWN, "j", const.KEY_CTRL_C, "q"])
    with patch("oops.ui.get_key", side_effect=lambda: next(keys)):
        actions = list(islice(ui.read_actions(), 8))
    assert actions == [
        const.ACTION_SELECT,
        const.ACTION_SELECT,
        const.ACTION_PREVIOUS,
        const.ACTION_PREVIOUS,
        const.ACTION_NEXT,
        const.ACTION_NEXT,
        const.ACTION_ABORT,
        const.ACTION_ABORT,
    ]


def test_command_selector() -> None:
    sel = ui.CommandSelector([CorrectedCommand("a", None, 1), CorrectedCommand("b", None, 2)])
    assert sel.value.script == "a"
    sel.next()
    assert sel.value.script == "b"
    sel.next()
    assert sel.value.script == "a"
    sel.previous()
    assert sel.value.script == "b"


@pytest.mark.usefixtures("no_colors")
class TestSelectCommand:
    def test_empty_default_and_custom_message(
        self, capsys: pytest.CaptureFixture[str], os_environ, reset_settings
    ) -> None:
        assert ui.select_command([]) is None
        assert capsys.readouterr().err == "Oops! No matching fix found\n"

        os_environ["OOPS_ALIAS"] = "fix"
        assert ui.select_command([]) is None
        assert capsys.readouterr().err == "Nothing found\n"

        reset_settings.no_match_message = "Custom empty"
        assert ui.select_command([]) is None
        assert capsys.readouterr().err == "Custom empty\n"

    def test_without_confirmation(self, capsys: pytest.CaptureFixture[str], reset_settings) -> None:
        reset_settings.require_confirmation = False
        cmds = [CorrectedCommand("ls", lambda *_: None, 100)]
        assert ui.select_command(cmds) == cmds[0]
        assert capsys.readouterr().err == f"{const.USER_COMMAND_MARK}ls (+side effect)\n"

    def test_interactive_select_and_abort(self, capsys: pytest.CaptureFixture[str]) -> None:
        cmds = [CorrectedCommand("ls", None, 100), CorrectedCommand("cd", None, 200)]
        keys = iter([const.KEY_DOWN, "\n"])
        with patch("oops.ui.get_key", side_effect=lambda: next(keys)):
            selected = ui.select_command(cmds)
        assert selected == cmds[1]
        err = capsys.readouterr().err
        assert "ls [enter/↑/↓/ctrl+c]" in err
        assert "cd [enter/↑/↓/ctrl+c]\n" in err

        with patch("oops.ui.get_key", return_value=const.KEY_CTRL_C):
            assert ui.select_command(cmds) is None
        assert "Aborted\n" in capsys.readouterr().err
