"""Bash shell adapter."""

from __future__ import annotations

import os
from subprocess import PIPE, Popen
from tempfile import gettempdir
from uuid import uuid4

from ..conf import settings
from ..const import ARGUMENT_PLACEHOLDER, USER_COMMAND_MARK
from ..utils import DEVNULL, memoize
from .generic import Generic, ShellConfiguration


class Bash(Generic):
    friendly_name = "Bash"

    def app_alias(self, alias_name: str) -> str:
        alter_history = "history -s $OOPS_CMD;" if settings.alter_history else ""
        return f"""
            function {alias_name} () {{
                OOPS_PYTHONIOENCODING=$PYTHONIOENCODING;
                export OOPS_SHELL=bash;
                export OOPS_ALIAS={alias_name};
                export OOPS_SHELL_ALIASES=$(alias);
                export OOPS_HISTORY=$(fc -ln -10);
                export PYTHONIOENCODING=utf-8;
                OOPS_CMD=$(
                    oops {ARGUMENT_PLACEHOLDER} "$@"
                ) && eval "$OOPS_CMD";
                unset OOPS_HISTORY;
                export PYTHONIOENCODING=$OOPS_PYTHONIOENCODING;
                {alter_history}
            }}
        """

    def instant_mode_alias(self, alias_name: str) -> str:
        instant_env = os.environ.get("OOPS_INSTANT_MODE", "")
        if instant_env.lower() == "true":
            mark = USER_COMMAND_MARK + "\b" * len(USER_COMMAND_MARK)
            return f"""
                export PS1="{mark}$PS1";
                {self.app_alias(alias_name)}
            """
        log_path = os.path.join(gettempdir(), f"oops-script-log-{uuid4().hex}")
        return f"""
            export OOPS_INSTANT_MODE=True;
            export OOPS_OUTPUT_LOG={log_path};
            oops --shell-logger {log_path};
            rm -f {log_path};
            exit
        """

    def _parse_alias(self, alias: str) -> tuple[str, str]:
        name, value = alias.replace("alias ", "", 1).split("=", 1)
        if len(value) >= 2 and (
            (value[0] == value[-1] == '"') or (value[0] == value[-1] == "'")
        ):
            value = value[1:-1]
        return name, value

    @memoize
    def get_aliases(self) -> dict[str, str]:
        raw = os.environ.get("OOPS_SHELL_ALIASES", "")
        return dict(
            self._parse_alias(alias)
            for alias in raw.split("\n")
            if alias and "=" in alias
        )

    def _get_history_file_name(self) -> str:
        return os.environ.get("HISTFILE", os.path.expanduser("~/.bash_history"))

    def _get_history_line(self, command_script: str) -> str:
        return f"{command_script}\n"

    def how_to_configure(self) -> ShellConfiguration:
        bashrc = os.path.join(os.path.expanduser("~"), ".bashrc")
        bash_profile = os.path.join(os.path.expanduser("~"), ".bash_profile")
        if os.path.exists(bashrc):
            config = "~/.bashrc"
        elif os.path.exists(bash_profile):
            config = "~/.bash_profile"
        else:
            config = "~/.bashrc"

        return self._create_shell_configuration(
            content='eval "$(oops --alias)"',
            path=config,
            reload=f"source {config}",
        )

    def _get_version(self) -> str:
        proc = Popen(["bash", "-c", "echo $BASH_VERSION"], stdout=PIPE, stderr=DEVNULL)
        assert proc.stdout is not None
        try:
            return proc.stdout.read().decode("utf-8", errors="replace").strip()
        finally:
            proc.stdout.close()
            proc.wait()
