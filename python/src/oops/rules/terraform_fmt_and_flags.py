from __future__ import annotations

from ..types import Command
from ..utils import for_app, replace_argument

_BARE_FLAGS = (
    "auto-approve",
    "recursive",
    "destroy",
    "json",
    "upgrade",
    "reconfigure",
    "migrate-state",
)
_KV_PREFIXES = ("var=", "var-file=", "out=")
_FLAG_ERR_HINTS = ("too many command line arguments", "usage: terraform", "expected")


def _find_unprefixed_flag(parts: list[str]) -> str | None:
    for tok in parts[2:]:
        if tok in _BARE_FLAGS or any(tok.startswith(p) for p in _KV_PREFIXES):
            return tok
    return None


@for_app("terraform", at_least=2)
def match(command: Command) -> bool:
    parts = command.script_parts
    output = command.output or ""
    lower = output.lower()

    if "fmt" in parts[1:] and "-check" in parts[1:] and any(
        line.strip().endswith(".tf") for line in output.splitlines()
    ):
        return True

    if any(h in lower for h in _FLAG_ERR_HINTS) and _find_unprefixed_flag(parts) is not None:
        return True

    return False


def get_new_command(command: Command) -> str | list[str]:
    parts = command.script_parts
    output = command.output or ""
    if "fmt" in parts[1:] and "-check" in parts[1:] and any(
        line.strip().endswith(".tf") for line in output.splitlines()
    ):
        return ["terraform fmt", "terraform fmt -recursive"]

    tok = _find_unprefixed_flag(parts)
    if tok:
        return replace_argument(command.script, tok, f"-{tok}")
    return []
