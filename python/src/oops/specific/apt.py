"""APT package manager availability helper."""

from __future__ import annotations

from ..utils import which

apt_available = bool(which("apt-get"))
