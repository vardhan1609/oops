"""Nix package manager availability helper."""

from __future__ import annotations

from ..utils import which

nix_available = bool(which("nix"))
