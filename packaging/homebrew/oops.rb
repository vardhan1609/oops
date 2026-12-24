class Oops < Formula
  include Language::Python::Virtualenv

  desc "Magnificent app which corrects your previous console command (customizable oops alias)"
  homepage "https://github.com/oops-cli/oops"
  url "https://files.pythonhosted.org/packages/source/o/oops/oops-1.0.0.tar.gz"
  # sha256 updated automatically by .github/workflows/release.yml on tagged releases
  sha256 "0000000000000000000000000000000000000000000000000000000000000000"
  license "MIT"
  head "https://github.com/oops-cli/oops.git", branch: "main"

  depends_on "python@3.12"

  resource "psutil" do
    url "https://files.pythonhosted.org/packages/source/p/psutil/psutil-6.0.0.tar.gz"
    sha256 "0000000000000000000000000000000000000000000000000000000000000000"
  end

  resource "colorama" do
    url "https://files.pythonhosted.org/packages/source/c/colorama/colorama-0.4.6.tar.gz"
    sha256 "0000000000000000000000000000000000000000000000000000000000000000"
  end

  def install
    virtualenv_install_with_resources
  end

  def caveats
    <<~EOS
      To initialize the default `oops` shell function, add one of the following
      to your shell profile and restart your shell:

        # Bash (~/.bashrc) or Zsh (~/.zshrc):
        eval "$(#{opt_bin}/oops --alias)"

        # Fish (~/.config/fish/config.fish):
        #{opt_bin}/oops --alias | source

        # Custom alias name (e.g. `fix` instead of `oops`):
        eval "$(#{opt_bin}/oops --alias fix)"
        export OOPS_ALIAS="fix"
    EOS
  end

  test do
    assert_match "oops 1.0.0", shell_output("#{bin}/oops --version 2>&1")
    assert_match "function oops", shell_output("OOPS_SHELL=bash #{bin}/oops --alias")
    assert_match "function customcmd", shell_output("OOPS_SHELL=bash #{bin}/oops --alias customcmd")
  end
end
