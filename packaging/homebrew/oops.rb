class Oops < Formula
  include Language::Python::Virtualenv

  desc "Magnificent app which corrects your previous console command (customizable oops alias)"
  homepage "https://github.com/vardhan1609/oops"
  url "https://files.pythonhosted.org/packages/source/o/oops-fix/oops_fix-1.0.0.tar.gz"
  # sha256 updated once oops-fix 1.0.0 is published on PyPI
  sha256 "0000000000000000000000000000000000000000000000000000000000000000"
  license "MIT"
  head "https://github.com/vardhan1609/oops.git", branch: "main"

  depends_on "python@3.12"

  resource "psutil" do
    url "https://files.pythonhosted.org/packages/18/c7/8c6872f7372eb6a6b2e4708b88419fb46b857f7a2e1892966b851cc79fc9/psutil-6.0.0.tar.gz"
    sha256 "8faae4f310b6d969fa26ca0545338b21f73c6b15db7c4a8d934a5482faa818f2"
  end

  resource "colorama" do
    url "https://files.pythonhosted.org/packages/d8/53/6f443c9a4a8358a93a6792e2acffb9d9d5cb0a5cfd8802644b7b1c9a02e4/colorama-0.4.6.tar.gz"
    sha256 "08695f5cb7ed6e0531a2057297297273c47b8cae5a63ffc6d6ed5c201be6e44"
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
