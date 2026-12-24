"""DNF package manager availability helper."""

from __future__ import annotations

from ..utils import which

dnf_available = bool(which("dnf"))
