from __future__ import annotations

import tarfile

from ..shells import shell
from ..types import Command
from ..utils import for_app
from ._helpers import remove_extracted_files

tar_extensions = (
    ".tar", ".tar.Z", ".tar.bz2", ".tar.gz", ".tar.lz",
    ".tar.lzma", ".tar.xz", ".taz", ".tb2", ".tbz", ".tbz2",
    ".tgz", ".tlz", ".txz", ".tz",
)


def _is_tar_extract(cmd: str) -> bool:
    if "--extract" in cmd:
        return True
    parts = cmd.split()
    return len(parts) > 1 and "x" in parts[1]


def _tar_file(parts: list[str]) -> tuple[str, str] | None:
    for part in parts:
        for ext in tar_extensions:
            if part.endswith(ext):
                return part, part[: len(part) - len(ext)]
    return None


@for_app("tar")
def match(command: Command) -> bool:
    return (
        "-C" not in command.script
        and _is_tar_extract(command.script)
        and _tar_file(command.script_parts) is not None
    )


def get_new_command(command: Command) -> str:
    tar_info = _tar_file(command.script_parts)
    assert tar_info is not None
    target_dir = shell.quote(tar_info[1])
    return shell.and_(f"mkdir -p {target_dir}", f"{command.script} -C {target_dir}")


def side_effect(old_cmd: Command, command: str) -> None:
    tar_info = _tar_file(old_cmd.script_parts)
    if not tar_info:
        return
    with tarfile.open(tar_info[0], "r:*") as archive:
        remove_extracted_files(archive.getnames())
