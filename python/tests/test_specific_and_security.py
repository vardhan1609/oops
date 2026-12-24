from __future__ import annotations

import tarfile
import zipfile
from pathlib import Path
from unittest.mock import patch

import pytest

from oops import Command
from oops.rules import (
    brew_unknown_command,
    choco_install,
    colcon_build,
    dirty_untar,
    dirty_unzip,
    man,
    pacman_invalid_option,
    ros1_to_ros2,
    ros2_name_leading_slash,
    ros2_unknown_command,
    ros_not_sourced,
    ssh_known_hosts,
    switch_lang,
    terraform_fmt_and_flags,
    terraform_force_unlock,
    terraform_init,
    terraform_subcommand,
    terraform_workspace,
    whois,
)
from oops.specific import archlinux, brew, choco, git, sudo


def test_git_support_and_sudo_support() -> None:
    @git.git_support
    def git_fn(cmd: Command) -> str:
        return cmd.script

    assert git_fn(Command("ls", "")) is False
    assert git_fn(
        Command("git co", "19:22:36 git.c:282 trace: alias expansion: co => 'checkout'")
    ) == "git checkout"

    @sudo.sudo_support
    def sudo_fn(cmd: Command) -> list[str]:
        return [cmd.script + " -a"]

    assert sudo_fn(Command("sudo ls", "")) == ["sudo ls -a"]
    assert sudo_fn(Command("ls", "")) == ["ls -a"]


def test_choco_and_brew_helpers(tmp_path: Path) -> None:
    assert choco.get_choco_package_arg(["choco", "install", "-y", "git", "--params=/x"]) == "git"
    assert choco.get_choco_package_arg(["cinst", "-y"]) is None

    assert choco_install.match(
        Command("choco install git -y", "Installing the following packages:\ngit")
    )
    assert choco_install.get_new_command(Command("cinst git -y", "")) == "cinst git.install -y"

    with patch("oops.specific.brew.subprocess.check_output", return_value=str(tmp_path)):
        brew.get_brew_path_prefix.clear_cache()  # type: ignore[attr-defined]
        assert brew.get_brew_path_prefix() == str(tmp_path)
    assert "install" in brew_unknown_command._brew_commands()


def test_pacman_invalid_option_boolean_bug_fixed() -> None:
    with patch("oops.specific.archlinux.utils.which", return_value=None):
        enabled, pkg_mgr = archlinux.archlinux_env()
        assert enabled is False
        assert pkg_mgr is None
    assert isinstance(pacman_invalid_option.enabled_by_default, bool)


def test_dirty_untar_and_unzip_block_path_traversal(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    work = tmp_path / "work"
    sibling = tmp_path / "work_evil"
    work.mkdir()
    sibling.mkdir()
    outside_file = tmp_path / "secret.txt"
    outside_file.write_text("keep", encoding="utf-8")
    sibling_file = sibling / "secret2.txt"
    sibling_file.write_text("keep2", encoding="utf-8")

    monkeypatch.chdir(work)

    # Create tar with traversal entries and valid local entry
    tar_path = work / "bundle.tar"
    local_file = work / "safe.txt"
    local_file.write_text("temp", encoding="utf-8")
    with tarfile.open(tar_path, "w") as tf:
        tf.add(local_file, arcname="safe.txt")
        tf.add(outside_file, arcname="../secret.txt")
        tf.add(sibling_file, arcname="../work_evil/secret2.txt")

    assert dirty_untar.match(Command("tar xf bundle.tar", ""))
    dirty_untar.side_effect(Command("tar xf bundle.tar", ""), "")
    assert not local_file.exists()
    assert outside_file.exists()
    assert sibling_file.exists()

    # Same protection for dirty_unzip
    zip_path = work / "bundle.zip"
    local2 = work / "safe2.txt"
    local2.write_text("temp2", encoding="utf-8")
    with zipfile.ZipFile(zip_path, "w") as zf:
        zf.write(local2, arcname="safe2.txt")
        zf.writestr("../secret.txt", "overwrite")
        zf.writestr("../work_evil/secret2.txt", "overwrite2")

    assert dirty_unzip.match(Command("unzip bundle.zip", ""))
    dirty_unzip.side_effect(Command("unzip bundle.zip", ""), "")
    assert not local2.exists()
    assert outside_file.exists()
    assert sibling_file.exists()


def test_ssh_known_hosts_rejects_arbitrary_non_known_hosts_files(tmp_path: Path) -> None:
    secret = tmp_path / "passwd"
    secret.write_text("line1\nline2\n", encoding="utf-8")
    kh = tmp_path / "known_hosts"
    kh.write_text("host1\nhost2\nhost3\n", encoding="utf-8")

    bad_err = f"WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!\nOffending RSA key in {secret}:1"
    ssh_known_hosts.side_effect(Command("ssh example.com", bad_err), "ssh example.com")
    assert secret.read_text(encoding="utf-8") == "line1\nline2\n"

    good_err = f"WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!\nOffending RSA key in {kh}:2"
    ssh_known_hosts.side_effect(Command("ssh example.com", good_err), "ssh example.com")
    assert kh.read_text(encoding="utf-8") == "host1\nhost3\n"

    # Out-of-bounds line number ignored safely
    oob_err = f"WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!\nOffending RSA key in {kh}:99"
    ssh_known_hosts.side_effect(Command("ssh example.com", oob_err), "ssh example.com")
    assert kh.read_text(encoding="utf-8") == "host1\nhost3\n"


def test_switch_lang_and_man_do_not_mutate_command() -> None:
    ko_cmd = Command("ㅣㄴ -ㅣㅁ", "command not found")
    assert switch_lang.get_new_command(ko_cmd) == "ls -la"
    assert ko_cmd.script == "ㅣㄴ -ㅣㅁ"

    man_cmd = Command("man read", "No manual entry")
    res = man.get_new_command(man_cmd)
    assert res == ["man 3 read", "man 2 read", "read --help"]
    assert man_cmd.script_parts == ["man", "read"]


def test_whois_handles_domain_without_dot_or_slash() -> None:
    assert whois.get_new_command(Command("whois localhost", "")) == []


def test_ros_and_ros2_rules(tmp_path: Path, monkeypatch: pytest.MonkeyPatch, os_environ) -> None:
    monkeypatch.chdir(tmp_path)
    os_environ["ROS_DISTRO"] = "humble"
    os_environ["OOPS_SHELL"] = "zsh"
    assert ros_not_sourced.match(Command("rviz2", "rviz2: command not found"))
    assert (
        ros_not_sourced.get_new_command(Command("rviz2", "rviz2: command not found"))
        == "source /opt/ros/humble/setup.zsh && rviz2"
    )

    os_environ["OOPS_SHELL"] = "bash"
    (tmp_path / "install").mkdir()
    (tmp_path / "install" / "setup.bash").write_text("# setup\n", encoding="utf-8")
    pkg_cmd = Command("ros2 run my_pkg my_node", "Package 'my_pkg' not found")
    assert ros_not_sourced.match(pkg_cmd)
    assert ros_not_sourced.get_new_command(pkg_cmd) == "source install/setup.bash && ros2 run my_pkg my_node"

    assert ros2_unknown_command.get_new_command(
        Command("ros2 -v", "usage: ros2\nros2: error: unrecognized arguments: -v")
    ) == ["ros2 --version"]
    assert ros2_unknown_command.get_new_command(
        Command("ros2 msg show std_msgs/msg/String", "usage: ros2\ninvalid choice: 'msg'")
    ) == ["ros2 interface show std_msgs/msg/String"]
    assert ros2_unknown_command.get_new_command(
        Command("ros2 param dmp /n", "usage: ros2 param")
    )[0] == "ros2 param dump /n"

    assert ros2_name_leading_slash.get_new_command(
        Command("ros2 topic echo chatter", "Invalid topic name: must start with a '/'")
    ) == "ros2 topic echo /chatter"

    src_dir = tmp_path / "ros2_ws" / "src"
    src_dir.mkdir(parents=True)
    monkeypatch.chdir(src_dir)
    assert colcon_build.match(Command("colcon build", "WARNING: no packages found in src"))
    assert colcon_build.get_new_command(Command("colcon build", "WARNING: error")) == "cd .. && colcon build"
    assert colcon_build.get_new_command(
        Command("colcon biuld", "usage: colcon\ninvalid choice: 'biuld'")
    )[0] == "colcon build"

    catkin_cmd = Command("catkin_make --pkg my_pkg", "catkin_make: command not found")
    assert ros1_to_ros2.match(catkin_cmd)
    assert ros1_to_ros2.get_new_command(catkin_cmd) == "colcon build --packages-select my_pkg"


def test_terraform_rules_extended() -> None:
    lock_err = Command("terraform plan", "Error: Inconsistent dependency lock file")
    assert terraform_init.match(lock_err)
    assert terraform_init.get_new_command(lock_err) == "terraform init -upgrade && terraform plan"

    exists_ws = Command('terraform workspace new dev', 'Workspace "dev" already exists')
    assert terraform_workspace.match(exists_ws)
    assert terraform_workspace.get_new_command(exists_ws) == "terraform workspace select dev"

    assert terraform_subcommand.get_new_command(
        Command("terraform state ls", "Usage: terraform state")
    ) == ["terraform state list"]
    assert terraform_subcommand.get_new_command(
        Command("terraform -v", "Too many command line arguments")
    ) == "terraform -version"

    assert terraform_fmt_and_flags.get_new_command(
        Command("terraform fmt -check", "main.tf\nvariables.tf\n")
    ) == ["terraform fmt", "terraform fmt -recursive"]
    assert terraform_fmt_and_flags.get_new_command(
        Command("terraform plan destroy", "Too many command line arguments")
    ) == "terraform plan -destroy"

    locked_err = Command(
        "terraform apply",
        "Error acquiring the state lock\n  ID: 1234abcd-5678-90ef-1234-567890abcdef",
    )
    assert terraform_force_unlock.match(locked_err)
    assert terraform_force_unlock.get_new_command(locked_err) == [
        "terraform force-unlock 1234abcd-5678-90ef-1234-567890abcdef && terraform apply",
        "terraform force-unlock -force 1234abcd-5678-90ef-1234-567890abcdef && terraform apply",
    ]
