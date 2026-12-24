"""npm availability and project script discovery helpers."""

from __future__ import annotations

import re
from subprocess import PIPE, Popen

from ..utils import eager, memoize, which

npm_available = bool(which("npm"))


@memoize
@eager
def get_scripts() -> list[str]:
    """Return custom npm scripts parsed from `npm run-script`."""
    proc = Popen(["npm", "run-script"], stdout=PIPE, stderr=PIPE)
    assert proc.stdout is not None
    try:
        lines = proc.stdout.readlines()
    finally:
        proc.stdout.close()
        if proc.stderr:
            proc.stderr.close()
        proc.wait()

    should_yield = False
    scripts: list[str] = []
    for raw_line in lines:
        line = raw_line.decode("utf-8", errors="replace")
        if "available via `npm run-script`:" in line:
            should_yield = True
            continue
        if should_yield and re.match(r"^  [^ ]+", line):
            scripts.append(line.strip().split(" ")[0])
    return scripts
