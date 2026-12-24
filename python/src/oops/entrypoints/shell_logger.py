"""POSIX PTY + mmap session logger entrypoint (Linux/macOS only)."""

from __future__ import annotations

import array
import mmap
import os
import signal
import sys
from collections.abc import Callable
from functools import partial

from .. import const, logs

if sys.platform == "win32":
    raise ImportError("Shell logger supports only Linux and macOS")
else:
    import fcntl
    import pty
    import termios
    import tty


def _read(f: mmap.mmap, fd: int) -> bytes:
    data = os.read(fd, 1024)
    try:
        f.write(data)
    except ValueError:
        position = const.LOG_SIZE_IN_BYTES - const.LOG_SIZE_TO_CLEAN
        f.move(0, const.LOG_SIZE_TO_CLEAN, position)
        f.seek(position)
        f.write(b"\x00" * const.LOG_SIZE_TO_CLEAN)
        f.seek(position)
        f.write(data)
    return data


if sys.platform != "win32":

    def _set_pty_size(master_fd: int) -> None:
        buf = array.array("h", [0, 0, 0, 0])
        fcntl.ioctl(pty.STDOUT_FILENO, termios.TIOCGWINSZ, buf, True)
        fcntl.ioctl(master_fd, termios.TIOCSWINSZ, buf)

    def _spawn(shell_bin: str, master_read: Callable[[int], bytes]) -> int:
        pid, master_fd = pty.fork()
        if pid == pty.CHILD:
            os.execlp(shell_bin, shell_bin)

        try:
            mode = termios.tcgetattr(pty.STDIN_FILENO)
            tty.setraw(pty.STDIN_FILENO)
            restore = True
        except termios.error:
            restore = False

        _set_pty_size(master_fd)
        signal.signal(signal.SIGWINCH, lambda *_: _set_pty_size(master_fd))

        try:
            pty._copy(master_fd, master_read, pty._read)  # type: ignore[attr-defined]
        except OSError:
            if restore:
                termios.tcsetattr(pty.STDIN_FILENO, termios.TCSAFLUSH, mode)

        os.close(master_fd)
        return os.waitpid(pid, 0)[1]

    def shell_logger(output: str) -> None:
        """Spawn interactive shell in a PTY and log output to circular mmap file `output`."""
        shell_bin = os.environ.get("SHELL")
        if not shell_bin:
            logs.warn("Shell logger doesn't support your platform.")
            sys.exit(1)

        fd = os.open(output, os.O_CREAT | os.O_TRUNC | os.O_RDWR)
        try:
            os.write(fd, b"\x00" * const.LOG_SIZE_IN_BYTES)
            with mmap.mmap(fd, const.LOG_SIZE_IN_BYTES, mmap.MAP_SHARED, mmap.PROT_WRITE) as buf:
                return_code = _spawn(shell_bin, partial(_read, buf))
        finally:
            os.close(fd)

        sys.exit(return_code)

else:

    def shell_logger(output: str) -> None:
        """Raise ImportError on unsupported Windows platform."""
        raise ImportError("Shell logger supports only Linux and macOS")
