from __future__ import annotations

import json
import tarfile
import zipfile
from pathlib import Path
from typing import Any
from unittest.mock import patch

import pytest

from oops import Command, Rule
from oops.rules import BUNDLED_RULE_NAMES, get_bundled_rule_paths

PARITY_FILE = Path(__file__).resolve().parents[2] / "tests" / "parity" / "parity_fixtures.json"
PARITY_DATA = json.loads(PARITY_FILE.read_text(encoding="utf-8"))
CASES_BY_RULE: dict[str, dict[str, Any]] = {c["rule"]: c for c in PARITY_DATA["cases"]}


def test_all_178_rules_present_and_covered() -> None:
    paths = get_bundled_rule_paths()
    loaded = [Rule.from_path(p) for p in paths]
    assert all(r is not None for r in loaded)
    loaded_names = {r.name for r in loaded if r is not None}
    assert loaded_names == set(BUNDLED_RULE_NAMES)
    assert len(loaded_names) == 178
    assert set(CASES_BY_RULE.keys()) == set(BUNDLED_RULE_NAMES)


def _load_rule_by_name(rule_name: str) -> Rule:
    for p in get_bundled_rule_paths():
        rule = Rule.from_path(p)
        if rule and rule.name == rule_name:
            return rule
    raise AssertionError(f"Rule not found: {rule_name}")


@pytest.mark.parametrize("case", PARITY_DATA["cases"], ids=lambda c: c["rule"])
def test_rule_parity_and_boundaries(
    case: dict[str, Any],
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
    no_memoize,
    os_environ,
) -> None:
    monkeypatch.chdir(tmp_path)

    for d in case.get("dirs", []):
        (tmp_path / d).mkdir(parents=True, exist_ok=True)
    for fname, content in case.get("files", {}).items():
        fpath = tmp_path / fname
        fpath.parent.mkdir(parents=True, exist_ok=True)
        fpath.write_text(content, encoding="utf-8")

    if "tarEntries" in case:
        tar_path = tmp_path / "foo.tar"
        with tarfile.open(tar_path, "w") as tf:
            for entry in case["tarEntries"]:
                ep = tmp_path / entry
                ep.write_text("x", encoding="utf-8")
                tf.add(ep, arcname=entry)
                ep.unlink()

    if "zipEntries" in case:
        zip_path = tmp_path / "foo.zip"
        with zipfile.ZipFile(zip_path, "w") as zf:
            for entry in case["zipEntries"]:
                zf.writestr(entry, "x")

    for k, v in case.get("env", {}).items():
        os_environ[k] = v

    rule_name = case["rule"]
    rule = _load_rule_by_name(rule_name)

    script = case["script"]
    if "historyContainsHomePath" in case:
        history = [f"cat {case['historyContainsHomePath']}"]
    elif "historyContainsTempPath" in case:
        target = str((tmp_path / case["historyContainsTempPath"]).resolve())
        history = [f"cat {target}"]
    else:
        history = case.get("history", [])

    exes = set(case.get("executables", []))
    subprocess_map: dict[str, str] = case.get("subprocess", {})

    def _fake_run_lines(args, **kwargs):
        joined = " ".join(args)
        return subprocess_map.get(joined, "").splitlines()

    def _fake_which(prog: str | None) -> str | None:
        if prog and prog in exes:
            return f"/usr/bin/{prog}"
        return None

    with (
        patch("oops.utils.get_all_executables", return_value=list(exes)),
        patch("oops.utils.which", side_effect=_fake_which),
        patch("oops.rules._helpers.run_command_lines", side_effect=_fake_run_lines),
        patch("oops.shells.shell.get_history", return_value=history),
    ):
        # Rule-specific module patches where module imported `which` or helpers directly
        patches = []
        if rule_name == "apt_get":
            pkg_map = case.get("aptPackages", {})
            patches.append(patch("oops.rules.apt_get.get_package", side_effect=lambda e: pkg_map.get(e)))
            patches.append(patch("oops.rules.apt_get.which", side_effect=_fake_which))
        elif rule_name in ("npm_missing_script", "npm_run_script"):
            scripts = case.get("npmScripts", [])
            patches.append(patch(f"oops.rules.{rule_name}.get_scripts", return_value=scripts))
        elif rule_name in ("pacman", "pacman_not_found"):
            pkg_map = case.get("pkgfile", {})
            patches.append(patch(f"oops.rules.{rule_name}.get_pkgfile", side_effect=lambda c: pkg_map.get(c, [])))
            if rule_name == "pacman":
                patches.append(patch("oops.rules.pacman.pacman", "pacman"))
        elif rule_name == "gradle_wrapper":
            patches.append(patch("oops.rules.gradle_wrapper.which", side_effect=_fake_which))
        elif rule_name == "no_command":
            patches.append(patch("oops.rules.no_command.get_all_executables", return_value=list(exes)))
            patches.append(patch("oops.rules.no_command.which", side_effect=_fake_which))
            patches.append(patch("oops.rules.no_command.get_valid_history_without_current", return_value=history))
        elif rule_name == "history":
            patches.append(patch("oops.rules.history.get_valid_history_without_current", return_value=history))
        elif rule_name == "path_from_history":
            patches.append(patch("oops.rules.path_from_history.get_valid_history_without_current", return_value=history))
        elif rule_name == "missing_space_before_subcommand":
            patches.append(patch("oops.rules.missing_space_before_subcommand.get_all_executables", return_value=list(exes)))
        elif rule_name == "wrong_hyphen_before_subcommand":
            patches.append(patch("oops.rules.wrong_hyphen_before_subcommand.get_all_executables", return_value=list(exes)))
        elif rule_name == "sudo_command_from_user_path":
            patches.append(patch("oops.rules.sudo_command_from_user_path.which", side_effect=_fake_which))
        elif rule_name == "git_clone_missing":
            patches.append(patch("oops.rules.git_clone_missing.which", side_effect=_fake_which))
        elif rule_name == "ros1_to_ros2":
            patches.append(patch("oops.rules.ros1_to_ros2.which", side_effect=_fake_which))
        elif rule_name == "chmod_x":
            patches.append(patch("oops.rules.chmod_x.os.access", return_value=False))
        elif rule_name == "brew_unknown_command":
            patches.append(patch("oops.rules.brew_unknown_command.get_brew_path_prefix", return_value=None))
        elif rule_name in (
            "apt_invalid_operation", "dnf_no_such_command", "docker_not_command",
            "gem_unknown_command", "git_checkout", "go_unknown_command",
            "gradle_no_task", "grunt_task_not_found", "gulp_not_task",
            "ifconfig_device_not_found", "omnienv_no_such_command",
            "port_already_in_use", "react_native_command_unrecognized",
            "yarn_command_not_found", "yum_invalid_operation",
        ):
            mod_name = rule_name
            patches.append(patch(f"oops.rules.{mod_name}.run_command_lines", side_effect=_fake_run_lines))

        for p in patches:
            p.start()
        try:
            cmd = Command(script, case["output"])
            assert rule.is_match(cmd), f"Expected rule {rule_name} to match {cmd}"
            results = [c.script for c in rule.get_corrected_commands(cmd)]
            assert len(results) >= 1, f"Expected non-empty fixes from {rule_name}"

            if "expected" in case:
                assert results == case["expected"], f"{rule_name}: got {results}"
            elif "expectedAnyOf" in case:
                assert results[0] in case["expectedAnyOf"], f"{rule_name}: got {results}"
            elif "expectedPrefix" in case:
                assert results[0].startswith(case["expectedPrefix"])
                if "expectedSuffix" in case:
                    assert results[0].endswith(case["expectedSuffix"])
            elif "expectedContains" in case:
                assert case["expectedContains"] in results[0]

            # Boundary: None output must not match when requires_output=True and must never crash
            if rule.requires_output:
                assert not rule.is_match(Command(script, None))
            # Boundary: Empty command must never crash
            assert rule.is_match(Command("", "")) in (True, False)
            # Negative test cases
            for neg in case.get("nonMatch", []):
                assert not rule.is_match(Command(neg["script"], neg["output"])), (
                    f"{rule_name} unexpectedly matched {neg}"
                )
        finally:
            for p in reversed(patches):
                p.stop()
