from __future__ import annotations

import zipfile

from ..shells import shell
from ..types import Command
from ..utils import for_app
from ._helpers import remove_extracted_files

requires_output = False


def _is_bad_zip(file_path: str) -> bool:
    try:
        with zipfile.ZipFile(file_path, "r") as archive:
            return len(archive.namelist()) > 1
    except Exception:
        return False


def _zip_file(command: Command) -> str | None:
    for part in command.script_parts[1:]:
        if not part.startswith("-"):
            return part if part.endswith(".zip") else f"{part}.zip"
    return None


@for_app("unzip")
def match(command: Command) -> bool:
    if "-d" in command.script:
        return False
    zip_file = _zip_file(command)
    return bool(zip_file and _is_bad_zip(zip_file))


def get_new_command(command: Command) -> str:
    zip_file = _zip_file(command) or ""
    return f"{command.script} -d {shell.quote(zip_file[:-4])}"


def side_effect(old_cmd: Command, command: str) -> None:
    zip_file = _zip_file(old_cmd)
    if not zip_file:
        return
    with zipfile.ZipFile(zip_file, "r") as archive:
        remove_extracted_files(archive.namelist())
