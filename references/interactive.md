# 职业漫游

## 先确认宿主与登录状态

从技能目录运行，Skill 需要 Node.js 18+，无第三方依赖。各模型的官方 CLI 需单独安装，运行环境按各自文档准备。听从用户选择，不因使用 Claude Code 或 Antigravity 就默认已有 Codex 账号。只检查配置是否齐全，不打印凭证。无法在用户电脑常驻运行时，直接走离线流程。

| 优先顺序 | 启动之前 | 后台命令 | 端口和 kind |
| --- | --- | --- | --- |
| WorkBuddy 或 WorkBuddy Code | `node scripts/serve.js --check --provider workbuddy` | `node scripts/serve.js --provider workbuddy` | 4182，workbuddy |
| DeepSeek Harness | `node scripts/serve.js --check --provider dsh` | `node scripts/serve.js --provider dsh` | 4183，dsh |
| 指定豆包或在豆包工作中 | `doubao auth status --verify` 成功 | `node scripts/serve.js --provider doubao` | 4179，doubao |
| 已配置兼容服务 | `COMPASS_BASE_URL` 和 `COMPASS_MODEL` 齐全，`COMPASS_PROVIDER` 留空 | `node scripts/serve.js` | 4178，custom |
| 其他宿主，包括 Codex、Claude Code、Antigravity | `codex login status` 成功，确认使用此账号 | `node scripts/serve.js --provider codex` | 4178，codex |

用户的明确选择优先。WorkBuddy 和 dsh 的检查只确认命令及其参数，首次发问才验证授权。若指定的提供方不可用，直接回退到离线页。CLI 缺失、未登录或检查超时不应继续启动不可用的模型服务。豆包或 Codex 的桌面授权和 CLI 状态可能不同。

## 后台启动与探活

使用宿主提供的后台进程功能。先按上表确定提供方，再用同一组启动参数运行 `node scripts/serve.js --launch-info`，依次读取提供方、端口和启动方式。只在请求为 `reuse` 且旧服务返回 `reusable: true` 时复用。专用请求应选择空闲端口。

新启动的服务必须核对本次进程、应用和提供方。专用服务正常返回 `reusable: false`，本次启动可用。macOS 或 Linux 可以在登录检查通过后运行以下命令。最后一行按上表选择参数，例如豆包用 `launch_career_compass --provider doubao`，兼容服务用 `launch_career_compass`。

```sh
launch_career_compass() (
  set -eu
  config=$(node scripts/serve.js --launch-info "$@")
  read -r kind port policy <<EOF
$config
EOF
  url="http://127.0.0.1:$port"
  probe() {
    curl --noproxy '*' --max-time 2 -fsS -H 'X-Compass-Launch: check' "$@" "$url/api/identity"
  }
  if identity=$(probe 2>/dev/null); then
    [ "$policy" = reuse ] || exit 1
    check=reusable
  else
    nohup node scripts/serve.js "$@" </dev/null >/dev/null 2>&1 &
    service_pid=$!
    identity=$(probe --retry 18 --retry-connrefused --retry-delay 1 -H "X-Compass-Process: $service_pid")
    check=sameProcess
  fi
  printf '%s' "$identity" | node -e '
    const data=JSON.parse(require("node:fs").readFileSync(0,"utf8"));
    if(data.app!=="career-compass"||data.kind!==process.argv[1]||data[process.argv[2]]!==true)process.exit(1);
  ' "$kind" "$check"
  printf '%s/\n' "$url"
)
launch_career_compass --provider codex
```

成功时只交付命令输出的本机链接。若端口被占用或归属不明，换空闲端口后用 `--port` 明确指定。若宿主不能传入进程编号，通过宿主进程管理功能核实本次进程持有该端口，再检查应用和提供方。无法确认时不要提供链接。探活只确认服务身份，不代表已完成模型生成。保持服务运行至使用结束，仅停止自己启动且已核实的进程。双击 macOS 启动器时请保持终端打开，可按 Ctrl+C 退出。默认用系统浏览器，设置 `COMPASS_BROWSER_APP` 可指定已安装的应用名或 .app 路径。

## 实操体验

从「做体验」点「开始盲测」或指定职业。新体验先交实际作品，补充情况后修改，先报感受再看自查标准。默认盲测按当前兴趣和经历选题，空白档案从取餐模拟开始。取餐场景可发多次问题，网页按关键词返回预设现场记录。其他场景按步骤给出固定材料。51 份情境可以关联多个岗位。岗位库中没有专属情境的方向，用相应的任务小样做简化演练。实操不等于入职或线下技能鉴定。

可以暂存草稿、表格和走访记录。完成后先看喜欢的活动、能力线索、学习潜力、容易消耗的部分，再按需揭晓职业。点「学一招，换个场景再试」能保留第二份作品。新建盲测不会把之前的记录送入本次盲测顾问。顾问复盘时用已提交作品，提示和本人自查分开看。离线页面只能做规则核对和自查，不能把勾选当作能力证明。

在「看方向」记录现实底线。点「核对条件」填写具体依据并标为受限，随后可重新核对。自由文字由本人或顾问核实，不在本地猜测资格。旧档案中的双轮选择题可原样继续，下一份新委托使用实操方式。

## 离线回退

```sh
node scripts/explore.js "<用户目录>/职业漫游.html"
```

将占位路径替换为用户工作目录下的新文件名。交付可独立打开的 HTML，用户在页面选择、体验、比较方向、调整计划和保存进度。当前对话中的 AI 继续担任职业顾问，按用户愿意分享的选择、作品或档案复盘。不要把远端机器的回环地址发给用户。完全不能运行脚本时，用纯对话版。

## 连接与数据

启动时默认空白。点击发送后，顾问可收到最近八条对话，以及导入档案和本次体验中最近四条已揭晓的记录。盲测进行中仅传当前题目、已做的选择和本轮对话。发送前可查看资料。首次绑定豆包时，还可能用到原会话的上下文。交付给他人的文件不得含预填资料。进度文件可通过「进度 → 载入档案」恢复，报告 HTML 可单独阅读。

macOS 启动器只复用同一提供方明确标记为可复用的服务。WorkBuddy、dsh、指定起始档案、兼容端点、豆包模型或续接会话时使用独立端口。已有专用服务或旧版服务占用端口时，可在终端指定其他空闲端口，例如 `./启动职业漫游.command --port 4180`。

- Codex 用短时只读任务，禁用审批与 MCP 并拦截非文字操作。遇到旧版不支持的选项时，仅在生成开始前，使用最小只读参数重试一次。使用账号额度，可能需要联网。[非交互调用](https://developers.openai.com/codex/noninteractive/) · [认证](https://developers.openai.com/codex/auth/)
- 如用户已有兼容 Chat Completions 的模型服务，进程环境中提供 COMPASS_BASE_URL 和 COMPASS_MODEL，可选 COMPASS_API_KEY。地址为 HTTPS 或本机 HTTP（例如 http://127.0.0.1:11434/v1），自动追加 /chat/completions。示例仅说明地址格式，模型名需使用实际已安装或已开通的名称。始终从安全的环境配置读取密钥，禁止要求贴到网页、聊天、脚本或报告。切换后重启服务并重新载入进度。未指定提供方、未配置兼容服务且未识别到 WorkBuddy 或 dsh 环境时，启动脚本默认选择 Codex。已选提供方不可用时，不静默切换。
- 仅在用户明确指定本机起始摘要文件时，通过 `--seed` 读取。优先使用页内导入，不把摘要、密钥、用户对话或会话编号打包。不要自动代发真实材料做测试。

## WorkBuddy 与 DeepSeek dsh

选择与启动宿主对应的入口。用户指定的 `--provider` 优先于 `COMPASS_PROVIDER`。两者都没有且未配置兼容服务时，启动脚本可根据 `CODEBUDDY_SESSION_ID` 或 `DSH_SHELL=1` 识别相应环境。两种标记同时存在时必须明确选择。标记仅用于选入口，不发送会话编号。启动后在「进度」或顾问面板确认提供方。保持页面打开即可连续追问，每次发送用新的临时目录和独立任务，不续接原桌面会话，不自动重发失败的问题。提交前可预览资料，模型服务可能使用额度或保留请求。

### WorkBuddy Code

1. 使用腾讯[官方 CLI](https://cloud.tencent.com.cn/document/product/1831/137000)，命令名是 `codebuddy`。如果没有，在用户同意后用 `npm install -g @tencent-ai/codebuddy-code` 安装。首次在终端启动 `codebuddy` 按提示登录。仅登录 WorkBuddy 桌面端不保证可用。
2. 运行 `node scripts/serve.js --provider workbuddy` 或在 macOS 双击「启动WorkBuddy职业漫游.command」。使用 CLI 默认型号，用户已确认型号时可在启动前用 `COMPASS_WORKBUDDY_MODEL` 指定。该入口不连接 WorkBuddy 办公桌面端的本地助理。
3. 按[命令参考](https://cloud.tencent.com.cn/document/product/1831/137026)使用单次文本任务，禁用内置工具、外部 MCP 配置和会话持久化，忽略个人项目设置。只解析最终答复。按 2.193.0 验证。

### DeepSeek Harness

1. 使用官方 [dsh](https://github.com/deepseek-ai/deepseek-harness) 命令。桌面版可在应用内管理 dsh 命令。未安装时经用户同意也可用 `npm install -g @deepseek-ai/dsh`。需要 0.4.0-rc.2 或更新版本。该测试版 npm 包要求 Node.js ^24.22.3 或 >=26.13.1。
2. 默认使用同一 dsh 主目录的 [DeepSeek 账号](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/llm/llm-deepseek-account/README.zh.md)。先在 DeepSeek Harness 登录，再运行 `node scripts/serve.js --provider dsh` 或在 macOS 双击「启动DeepSeek职业漫游.command」。默认型号为 `deepseek-flash`，用户确认其他可用型号时设置 `COMPASS_DSH_MODEL`。
3. 仅在用户明确选择 API 计费时设置 `COMPASS_DSH_AUTH=api`，由 dsh 读取已安全配置的 `DEEPSEEK_API_KEY`。不会从账号模式自动切换。未登录、缺失密钥或版本不符时，修正配置后再手动发送。
4. 通过[单次调用](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/bundle/headless/README.zh.md)的临时补丁选择授权方式、关闭工具及会话上传，临时会话在请求结束后清理。不修改用户的全局补丁。仅使用可信的官方 CLI 和本机配置。

## 豆包版

豆包和 Codex 用同一套插画、地图、交互和报告。macOS 可双击「启动豆包职业漫游.command」。启动前检查 Node 18+ 与 [字节 Doubao CLI](https://www.npmjs.com/package/@bytedance/doubao-cli)，已测 macOS ARM64 和 2.42.1。需要的是 `doubao`，不是开发工作台用的 dbx。若缺失，在用户同意后安装 `npm install -g @bytedance/doubao-cli`。首次用 `doubao login`，由用户本人扫码，检查 `doubao auth status --verify`。不要在对话中转贴登录凭证。

```sh
node scripts/serve.js --provider doubao
```

- 默认 [豆包职业漫游](http://127.0.0.1:4179/)。先查 `/api/identity` 的 kind 是否为 doubao。启动器不复用其他提供方的端口。用户明确指定模型且 `doubao model list --json` 中存在时才传 `--doubao-model <ID>`。默认走 Auto，不能据此声称已锁定某一具体模型。
- 每轮在独立临时工作目录中启动一次任务，要求仅输出文字，使用 ask_always，不启用免审批模式。有工具调用记录的结果会被拒收。这里是结果校验，不能代替系统沙箱。顾问回复使用豆包账号额度，豆包会话可能同步到云端。请不要提交凭据、隐私或不可信材料。
- 新页面默认新会话。服务在内存里按标签页保存豆包会话编号，后续指定原编号继续，空闲时不维持等待任务。刷新、导入、重置、清除本页对话或本机服务重启都会断开原绑定。记录最多保留 128 组，闲置 12 小时后失效。用户需自行保存旅程以便恢复画像。盲测启用独立会话，完成后再回到原顾问。
- 仅当用户明确指定一条豆包历史对话、可信来源能准确确定对应编号并确认该会话已结束时，在本机专用启动进程中以环境变量 COMPASS_DOUBAO_SESSION 提供该编号。首次发送前可勾选「接着启动时指定的豆包对话聊」。仅作一次明确续接，不猜最近会话，不从浏览器、用户输入或导入文件接受任意历史编号。若端口已在运行，使用新的空闲端口启动。不能让共享包、日志或 URL 携带历史编号。
- 不绑定具体历史会话时，只按每个页面独立续接。会话不可恢复、授权失效或模型变更时保持当前输入，不另开会话重发，不改用其他模型。清除网页对话不会删除豆包的历史。

## 交互边界

现职评估单列。选择「探索其他职业」后，保留可迁移能力的复盘，不安排同岗练习。其余意愿可以对比同职业的不同方向，点「怎么试」把一个实验加入计划。未选意愿时不默认用户愿意留任。

离线初筛会隐去识别到的现职和年限，先在全库按活动与证据比较，再将原职业移到单独的评估区。有现职时，主动发送 AI 深度分析会调用两次模型。第一轮用独立会话，只传隐去职位和年限的兴趣、经历、作品与消耗，不携带过去的聊天和岗位候选。第二轮结合初评、当前职业和意愿复核。职业名称识别依赖已填信息，具体经历也可能暗示职业。建议发送前展开资料检查。普通问答与在做的盲测不触发两轮分析。
草稿仅在当前标签页的 `sessionStorage` 暂存。同一离线文件或同一次服务启动可在刷新后恢复，导入成功会替换当前草稿。点击「重新开始」可清除本次草稿。若浏览器禁止暂存，请手动导出。换档案、重启服务、切换设备或关闭标签页前请先保存旅程。顾问仅在用户点击发送时接收当前摘要与问题。模型输出按纯文本展示，报告建议先预览，确认后写入。保存旅程时会保留已采纳的建议，调整工时和收入假设仍可查看。修改职业偏好或完成新体验后需要重新分析。页面无法访问实时报价和招聘信息，收入仅按用户给出的同口径假设测算。用户需要事实核验时在有联网能力的技能环境中查证。允许自评，不让粗略兴趣筛选冒充能力结论。无法观察的任务、不确定的资格和空榜单保留待验证。


## 采纳建议和修改工时

采纳后只显示当前行动清单。被替换的任务和勾选记录可在「过往行动」中展开查看。调整每周投入后，以工时滑块为准，原始经历和过往行动仍保留当时的记录。若返回的岗位名无法对应到任何候选，保留原手册并提示重新分析。只有顾问明确返回空候选列表时，才按暂缓推荐处理。

## 断线与恢复

顾问面板点击「检查本机连接」时，Codex 运行登录状态检查，豆包查询可用模型列表，兼容模式仅确认本机配置，首次提问时才请求指定的端点。检查均不请求生成、不提交用户经历。若发送失败，问题草稿在本页保留，可选「查看本地线索」继续或保存旅程，避免直接刷新丢失填写内容。服务重启后，新版页面遇到明确的会话变更时，只允许普通 Codex 页面自动重连同名可复用服务并重试一次。来源不符、模型切换、超时或上游异常不会自动重发。自定义模型变更时先导出进度，再从启动地址打开，载入进度并核对模型。问题文字及顾问聊天原文不随进度导出。
