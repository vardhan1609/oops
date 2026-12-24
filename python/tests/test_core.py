from __future__ import annotations

import asyncio
from pathlib import Path
from unittest.mock import Mock, patch

import pytest

from oops import (
    AsyncCorrector,
    Command,
    CorrectedCommand,
    Corrector,
    EmptyCommandError,
    Rule,
    const,
    corrector,
    get_corrected_commands,
    get_corrected_commands_async,
    organize_commands,
)
from oops.exceptions import (
    ConfigurationError,
    NoRuleMatchedError,
    OopsError,
    OutputReaderError,
    RuleLoadError,
    ScriptNotInLogError,
    ShellError,
    UnsupportedPlatformError,
)


def test_exception_hierarchy() -> None:
    for exc_cls in (
        EmptyCommandError,
        NoRuleMatchedError,
        ScriptNotInLogError,
        ConfigurationError,
        RuleLoadError,
        OutputReaderError,
        ShellError,
        UnsupportedPlatformError,
    ):
        assert issubclass(exc_cls, OopsError)


class TestCommand:
    def test_equality_repr_and_update(self) -> None:
        cmd = Command("ls -la", "out")
        assert cmd == Command("ls -la", "out")
        assert cmd != Command("ls", "out")
        assert cmd != "ls -la"
        assert "Command(script=ls -la, output=out)" == repr(cmd)
        updated = cmd.update(script="pwd")
        assert updated == Command("pwd", "out")
        assert cmd.script == "ls -la"

    def test_script_parts_returns_copy(self) -> None:
        cmd = Command("git commit -m 'hi there'", "")
        parts = cmd.script_parts
        assert parts == ["git", "commit", "-m", "hi there"]
        parts.append("extra")
        assert cmd.script_parts == ["git", "commit", "-m", "hi there"]

    def test_deprecated_stdout_stderr(self, capsys: pytest.CaptureFixture[str]) -> None:
        cmd = Command("echo hi", "hi")
        assert cmd.stdout == "hi"
        assert cmd.stderr == "hi"
        _, err = capsys.readouterr()
        assert "`stdout` is deprecated" in err
        assert "`stderr` is deprecated" in err

    def test_from_raw_script_empty_raises(self) -> None:
        for raw in ([], [""], ["   ", "\t"]):
            with pytest.raises(EmptyCommandError):
                Command.from_raw_script(raw)

    def test_from_raw_script_calls_output_reader(self) -> None:
        with patch("oops.types.get_output", return_value="output") as mock_get:
            cmd = Command.from_raw_script(["git", "status"])
        assert cmd == Command("git status", "output")
        mock_get.assert_called_once_with("git status", "git status")

    def test_from_raw_script_async(self) -> None:
        async def _fake_output(script: str, expanded: str) -> str:
            return f"async:{expanded}"

        with patch("oops.types.get_output_async", side_effect=_fake_output):
            cmd = asyncio.run(Command.from_raw_script_async(["echo", "ok"]))
        assert cmd == Command("echo ok", "async:echo ok")


class TestRuleAndCorrectedCommand:
    def test_corrected_command_equality_and_hash_ignore_priority(self) -> None:
        c1 = CorrectedCommand("ls", None, 100)
        c2 = CorrectedCommand("ls", None, 900)
        c3 = CorrectedCommand("ls", lambda *_: None, 100)
        assert c1 == c2
        assert c1 != c3
        assert len({c1, c2}) == 1

    def test_corrected_command_run_and_repeat(
        self, capsys: pytest.CaptureFixture[str], reset_settings, os_environ
    ) -> None:
        called: list[tuple[str, str]] = []
        reset_settings.repeat = True
        reset_settings.debug = True
        os_environ["OOPS_ALIAS"] = "myfix"
        cmd = CorrectedCommand("git branch", lambda old, new: called.append((old.script, new)), 100)
        cmd.run(Command("git brnch", ""))
        out, _ = capsys.readouterr()
        assert called == [("git brnch", "git branch")]
        assert "git branch || myfix --repeat --debug --force-command 'git branch'" == out

    def test_corrected_command_run_async(self, capsys: pytest.CaptureFixture[str], reset_settings) -> None:
        seen: list[str] = []

        async def _side(old_cmd: Command, new_script: str) -> None:
            await asyncio.sleep(0)
            seen.append(f"{old_cmd.script}->{new_script}")

        reset_settings.repeat = False
        cmd = CorrectedCommand("ls", _side, 100)
        asyncio.run(cmd.run_async(Command("sl", "")))
        out, _ = capsys.readouterr()
        assert seen == ["sl->ls"]
        assert out == "ls"

    def test_rule_requires_output_and_exception_safety(self, no_colors, capsys) -> None:
        rule_req = Rule("req", lambda _: True, lambda c: c.script, requires_output=True)
        assert not rule_req.is_match(Command("ls", None))

        failing = Rule("boom", Mock(side_effect=RuntimeError("fail")), lambda c: c.script)
        assert not failing.is_match(Command("ls", "err"))
        assert "[WARN] Rule boom:" in capsys.readouterr().err

    def test_rule_ignores_none_new_command(self) -> None:
        rule = Rule("empty", lambda _: True, lambda _: None)
        assert list(rule.get_corrected_commands(Command("foo", "bar"))) == []

    def test_rule_is_enabled_matrix(self, reset_settings) -> None:
        r_default = Rule("a", lambda _: True, lambda c: c.script, enabled_by_default=True)
        r_opt_in = Rule("b", lambda _: True, lambda c: c.script, enabled_by_default=False)
        reset_settings.rules = const.DEFAULT_RULES
        assert r_default.is_enabled is True
        assert r_opt_in.is_enabled is False
        reset_settings.rules = const.DEFAULT_RULES + ["b"]
        assert r_opt_in.is_enabled is True
        reset_settings.rules = ["b"]
        assert r_default.is_enabled is False
        assert r_opt_in.is_enabled is True

    def test_from_path_excludes_and_handles_load_failure(self, reset_settings, tmp_path: Path) -> None:
        bad = tmp_path / "broken.py"
        bad.write_text("raise ImportError('missing dep')\n", encoding="utf-8")
        assert Rule.from_path(bad) is None

        good = tmp_path / "ok.py"
        good.write_text("def match(c): return True\ndef get_new_command(c): return 'pwd'\n", encoding="utf-8")
        reset_settings.exclude_rules = ["ok"]
        assert Rule.from_path(good) is None


class TestCorrector:
    def test_organize_commands_dedup_and_sort(self) -> None:
        cmds = [
            CorrectedCommand("ls", None, 1000),
            CorrectedCommand("ls -la", None, 9000),
            CorrectedCommand("ls -lh", None, 100),
            CorrectedCommand("echo café", None, 200),
            CorrectedCommand("ls -lh", None, 9999),
        ]
        assert list(organize_commands(cmds)) == [
            CorrectedCommand("ls", None, 1000),
            CorrectedCommand("ls -lh", None, 100),
            CorrectedCommand("echo café", None, 200),
            CorrectedCommand("ls -la", None, 9000),
        ]

    def test_sync_and_async_corrector_parity(self) -> None:
        async def _async_match(cmd: Command) -> bool:
            await asyncio.sleep(0)
            return cmd.script == "sl"

        async def _async_fix(cmd: Command) -> str:
            await asyncio.sleep(0)
            return "ls"

        rules = [
            Rule("never", lambda _: False, lambda c: c.script, priority=10),
            Rule("sl_sync", lambda c: c.script == "sl", lambda _: "ls -la", priority=200),
            Rule("sl_async", _async_match, _async_fix, priority=100),
        ]
        sync_only = Corrector([rules[0], rules[1]])
        assert [c.script for c in sync_only.get_corrected_commands(Command("sl", "err"))] == ["ls -la"]

        async_cor = AsyncCorrector(rules)
        async_res = asyncio.run(async_cor.get_corrected_commands(Command("sl", "err")))
        assert [c.script for c in async_res] == ["ls", "ls -la"]

    def test_top_level_get_corrected_commands(self) -> None:
        rules = [
            Rule("r1", lambda _: True, lambda c: [c.script + "!", c.script + "@"], priority=60),
            Rule("r2", lambda _: True, lambda c: c.script + "#", priority=100),
        ]
        with patch("oops.corrector.get_rules", return_value=rules):
            sync_scripts = [c.script for c in get_corrected_commands(Command("x", "y"))]
            async_scripts = [
                c.script for c in asyncio.run(get_corrected_commands_async(Command("x", "y")))
            ]
        assert sync_scripts == ["x!", "x#", "x@"]
        assert async_scripts == ["x!", "x#", "x@"]

    def test_get_rules_discovers_bundled_rules(self) -> None:
        loaded = corrector.get_rules()
        names = {r.name for r in loaded}
        assert "sudo" in names
        assert "git_push" in names
        assert "test.py" in names
        assert "rm_root" not in names  # disabled by default
