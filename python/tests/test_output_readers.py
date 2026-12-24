from __future__ import annotations

import asyncio
from unittest.mock import Mock, patch

import pytest
from psutil import AccessDenied, TimeoutExpired

from oops import const
from oops.output_readers import ansi, get_output, get_output_async, read_log, rerun, shell_logger


class TestRerun:
    def test_rerun_success_and_invalid_utf8(self) -> None:
        proc_mock = Mock()
        popen_mock = Mock()
        popen_mock.pid = 123
        popen_mock.stdout.read.return_value = b"ls: illegal option -- \xc3\n"
        with (
            patch("oops.output_readers.rerun.Popen", return_value=popen_mock),
            patch("oops.output_readers.rerun.Process", return_value=proc_mock),
        ):
            out = rerun.get_output("ls", "ls")
        assert out == "ls: illegal option -- \ufffd\n"
        proc_mock.wait.assert_called_once_with(3)

    def test_rerun_timeout_kills_children(self, reset_settings) -> None:
        reset_settings.wait_command = 1
        proc_mock = Mock()
        proc_mock.wait.side_effect = TimeoutExpired(1)
        child1, child2 = Mock(pid=2), Mock(pid=3)
        child2.kill.side_effect = AccessDenied()
        proc_mock.children.return_value = [child1, child2]
        popen_mock = Mock(pid=1)
        with (
            patch("oops.output_readers.rerun.Popen", return_value=popen_mock),
            patch("oops.output_readers.rerun.Process", return_value=proc_mock),
        ):
            assert rerun.get_output("sleep 5", "sleep 5") is None
        child1.kill.assert_called_once()
        child2.kill.assert_called_once()
        proc_mock.kill.assert_called_once()

    def test_rerun_async_real_subprocess(self, reset_settings) -> None:
        reset_settings.wait_command = 5
        output = asyncio.run(get_output_async("echo hello", "echo hello"))
        assert output is not None
        assert "hello" in output


class TestAnsiAndReadLog:
    def test_ansi_rendering_strips_escapes(self) -> None:
        rendered = ansi.render_terminal_lines(["\x1b[31merror\x1b[0m", "abc\bd"])
        assert rendered == ["error", "abd"]

    def test_group_by_calls_and_script_lookup(self, os_environ) -> None:
        os_environ["PS1"] = "$ "
        lines = [
            f"{const.USER_COMMAND_MARK}$ git brnch",
            "git: 'brnch' is not a git command.",
            f"{const.USER_COMMAND_MARK}$ ls",
        ]
        grouped = list(read_log._group_by_calls(lines))
        assert len(grouped) == 2
        found = read_log._get_script_group_lines(grouped, "git brnch")
        assert found == [f"{const.USER_COMMAND_MARK}$ git brnch", "git: 'brnch' is not a git command."]

    def test_read_log_warns_without_env(self, capsys: pytest.CaptureFixture[str]) -> None:
        assert read_log.get_output("ls") is None
        assert "Output log isn't specified" in capsys.readouterr().err


class TestShellLoggerReader:
    def test_reads_matching_command_from_multiple_entries(self, os_environ, capsys) -> None:
        os_environ[const.SHELL_LOGGER_SOCKET_ENV] = "/tmp/fake.sock"
        commands = [
            {"command": "other", "output": "nope"},
            {"command": "sl", "output": "\x1b[31msl: not found\x1b[0m"},
        ]
        with (
            patch("os.path.exists", return_value=True),
            patch("oops.output_readers.shell_logger._get_last_n", return_value=commands),
        ):
            assert get_output("sl", "sl") == "sl: not found"

        with (
            patch("os.path.exists", return_value=True),
            patch("oops.output_readers.shell_logger._get_last_n", return_value=commands),
        ):
            assert shell_logger.get_output("missing") is None
        assert "Output isn't available" in capsys.readouterr().err
