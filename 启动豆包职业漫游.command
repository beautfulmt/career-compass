#!/bin/zsh
set -eu
cd "$(dirname "$0")"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
export COMPASS_PROVIDER=doubao
export COMPASS_PORT="${COMPASS_PORT:-4179}"
if ! command -v node >/dev/null || ! node -e 'process.exit(parseInt(process.versions.node)<18?1:0)'; then
  printf '需要 Node.js 18 或以上版本。\n'
  exit 1
fi
if ! command -v doubao >/dev/null; then
  if [[ -x "$HOME/Library/Application Support/doubao_cli/app/current/doubao" ]]; then
    export PATH="$HOME/Library/Application Support/doubao_cli/app/current:$PATH"
  else
    printf '当前未安装豆包 CLI，请先用 npm install -g @bytedance/doubao-cli 安装。\n'
    exit 1
  fi
fi
if ! doubao auth status --verify >/dev/null 2>&1; then
  printf '请用豆包手机端扫码登录，只在本机客户端确认。\n'
  doubao login
fi
exec ./启动职业漫游.command "$@"
