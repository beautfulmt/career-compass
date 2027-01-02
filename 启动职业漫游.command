#!/bin/zsh
set -eu
cd "$(dirname "$0")"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null || ! node -e 'process.exit(parseInt(process.versions.node)<18?1:0)'; then
  printf '需要安装 Node.js 18 或更高版本。\n'
  exit 1
fi
launch_info=$(node ./scripts/serve.js --launch-info "$@") || exit 1
read -r expected port reuse_policy <<< "$launch_info"
url="http://127.0.0.1:$port/"
service_pid=$$
matches_provider() {
  /usr/bin/curl -fsS --noproxy '*' --max-time 2 -H 'X-Compass-Launch: check' -H "X-Compass-Process: $service_pid" "${url}api/identity" 2>/dev/null | node -e '
    try {
      const m=JSON.parse(require("fs").readFileSync(0,"utf8"));
      if(m.app!=="career-compass"||m.kind!==process.argv[1])process.exit(1);
      if(process.argv[2]==="existing"&&m.reusable!==true)process.exit(2);
      if(process.argv[2]==="started"&&m.sameProcess!==true)process.exit(1);
    } catch {process.exit(1)}
  ' "$expected" "$1"
}
display_entry() {
  printf '职业探索手册  %s\n' "$url"
  local app="${COMPASS_BROWSER_APP:-}" candidate
  if [[ -n "$app" ]]; then
    app="${app%.app}.app"
    for candidate in "$app" "/Applications/$app" "$HOME/Applications/$app" "/System/Applications/$app"; do
      if [[ -d "$candidate" ]]; then
        /usr/bin/open -a "$candidate" "$url"
        return
      fi
    done
  fi
  /usr/bin/open "$url"
}
if matches_provider existing; then
  if [[ "$reuse_policy" == reuse ]]; then display_entry; exit 0; fi
  printf '端口 %s 已有服务，无法确认档案、模型或会话与本次设置一致。请换端口再试。\n' "$port"
  exit 1
elif [[ $? == 2 ]]; then
  printf '端口 %s 已有专用或旧版服务。为避免打开其他档案或会话，请换端口再试。\n' "$port"
  exit 1
fi
if /usr/sbin/lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then
  printf '端口 %s 已有其他服务或旧版页面。为避免调用错误账号，没有打开。请换端口再试。\n' "$port"; exit 1
fi
if [[ "$expected" == codex ]]; then
  cli=/Applications/ChatGPT.app/Contents/Resources/codex-cli/CodexCLI.app/Contents/MacOS/codex
  if [[ ! -x "$cli" ]]; then
    if ! command -v codex >/dev/null; then
      printf '未找到 Codex CLI。请安装并登录 Codex，或运行 node scripts/explore.js 职业漫游.html 生成离线版。\n'
      exit 1
    fi
    cli=codex
  fi
  if ! "$cli" login status >/dev/null 2>&1; then
    printf '请先运行 codex login 登录，或运行 node scripts/explore.js 职业漫游.html 生成离线版。\n'
    exit 1
  fi
fi
attempts=25
if [[ "$expected" == workbuddy || "$expected" == dsh ]]; then attempts=50; fi
(for ((n=0; n<attempts; n++)); do
   kill -0 "$service_pid" 2>/dev/null || break
   if matches_provider started; then display_entry; break; fi
   sleep 0.4
 done) &
exec node ./scripts/serve.js "$@"
