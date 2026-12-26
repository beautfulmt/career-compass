#!/bin/zsh
set -eu
cd "$(dirname "$0")"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then
  printf '需要安装 Node.js 18 或更高版本，也可直接使用离线版。\n'
  exit 1
fi
if [[ "${COMPASS_PROVIDER:-}" == "doubao" ]]; then
  expected=doubao
  port="${COMPASS_PORT:-4179}"
elif [[ -n "${COMPASS_BASE_URL:-}" && -z "${COMPASS_PROVIDER:-}" ]]; then
  expected=custom
  port="${COMPASS_PORT:-4178}"
else
  expected=codex
  port="${COMPASS_PORT:-4178}"
fi
[[ "$port" == <1-65535> ]] || { echo '请检查启动端口'; exit 1; }
url="http://127.0.0.1:$port/"
matches_provider() {
  /usr/bin/curl -fsS --noproxy '*' --max-time 2 "${url}api/identity" 2>/dev/null | node -e '
    try { const m=JSON.parse(require("fs").readFileSync(0,"utf8")); process.exit(m.app==="career-compass"&&m.kind===process.argv[1]?0:1) } catch {process.exit(1)}
  ' "$expected"
}
display_entry() {
  printf '职业探索手册  %s\n' "$url"
  printf '请在浏览器中打开上方本机地址。\n'
}
if matches_provider; then display_entry; exit 0;fi
if /usr/sbin/lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then
  printf '端口 %s 已有其他服务或旧版页面。为避免调用错误账号，没有打开。请换端口再试。\n' "$port"; exit 1
fi
(for n in {1..25}; do
   if matches_provider; then display_entry; break; fi
   sleep 0.4
 done) &
exec node ./scripts/serve.js --port "$port" "$@"
