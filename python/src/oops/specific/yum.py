"""YUM package manager availability helper."""

from __future__ import annotations

from ..utils import which

yum_available = bool(which("yum"))
