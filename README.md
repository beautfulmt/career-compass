# Career Compass · 职业漫游

**有些事你做得很好，但你愿意每天都做吗？** 职业漫游是一款中文职业规划 Skill。你可以先隐去职业名称，试做一段工作，再根据自己的选择、感受和过往经历，判断哪些方向值得投入。

可以全程离线体验，也可以在网页里向 **Codex、豆包、WorkBuddy Code 或 DeepSeek dsh** 提问，结合试做结果继续追问。

[下载 ZIP](https://github.com/beautfulmt/career-compass/archive/refs/heads/main.zip) · [快速体验](#快速体验) · [安装为 Skill](#安装为-skill) · [开启网页顾问](#开启网页顾问) · [看实际效果](#看实际效果)

![职业漫游首页，五站探索地图下方的轻量版、深度版和长期版可在同一屏内选择](docs/screenshots/map.png)

## 它能帮你做什么？

| 你可能在想 | 可以这样用 |
| --- | --- |
| 快毕业了，要不要做专业相关的工作？ | 从一次作业、社团活动或帮同学解决的问题开始，也可以跳过填写直接试做。 |
| 我不清楚自己的优势。 | 选出愿意多做和想少做的事。先做盲测，再看看你独立做了什么，哪些地方需要提示。 |
| 我已经有两个目标，选哪个？ | 对照岗位日常、能力缺口和工作中最消耗你的部分，调整权重看排序为什么会变。 |
| 我想转行或试试副业，值得现在开始吗？ | 给出每周能投入的时间，安排一项低成本试做。还可以用自己的收入假设比较留任、转岗和主业加副业。 |

做完可以带走一份 **HTML 职业探索手册**，里面有候选方向、判断依据、需要补充的证据和下一步练习。也可以保存进度，等做过一次真实尝试再回来复盘。

## 快速体验

只想先看效果？用离线版即可。**不需要登录，也不用填 API Key。**

1. 安装 [Node.js](https://nodejs.org/zh-cn/download) 18 或更高版本，已有 Node.js 可以跳过。
2. [下载并解压仓库](https://github.com/beautfulmt/career-compass/archive/refs/heads/main.zip)，在能看到 `SKILL.md` 和 `scripts` 的文件夹里打开终端。
3. 运行下面的命令，双击生成的 `career.html`。

```sh
node scripts/explore.js career.html
```

第一次推荐选 **轻量版**，用约 10 分钟完成一份模拟委托。也可以在地图上直接点「做体验 → 开始盲测」。想系统梳理经历可选深度版，约 30 至 60 分钟。打算边实践边调整目标，可选长期版。

内置 51 份模拟委托，覆盖多个岗位共享的日常工作。可以在网页上发问、填表、写通知、改方案。选择指定职业时，未覆盖的岗位使用简化小样。离线版会核对部分表格规则，开放作品由本人自查。需要实时提问时，再[开启网页顾问](#开启网页顾问)。

## 安装为 Skill

如果你已经在用支持 Agent Skills 的工具，可以直接在对话里调用。**只需选一种安装方式。** 仓库根目录就是技能目录，请保留 [SKILL.md](SKILL.md)、`assets`、`scripts`、`agents` 和 `references` 的相对位置。

### Codex

可以把下面这句话复制到有本机文件权限的 Codex 对话里。

```text
请从 https://github.com/beautfulmt/career-compass 安装职业漫游 Skill 到我的个人技能目录。
安装后检查能否识别 career-compass，并帮我打开离线体验页。
```

如果更习惯用 Git，也可以直接克隆到 [Codex 个人技能目录](https://developers.openai.com/codex/skills/)。

```sh
git clone https://github.com/beautfulmt/career-compass.git "$HOME/.agents/skills/career-compass"
```

新开一条 Codex 对话，输入下面这段话。

```text
用 $career-compass 帮我做一次职业探索。
我想先试两个不同的工作场景，等我说完感受，再告诉我对应哪些职业。
```

<details>
<summary><b>使用 Claude Code 或手动安装 ZIP</b></summary>

在 Claude Code 中，可以装到[个人技能目录](https://code.claude.com/docs/en/skills)，然后用 `/career-compass` 发起对话。

```sh
git clone https://github.com/beautfulmt/career-compass.git "$HOME/.claude/skills/career-compass"
```

没有 Git 时，把解压得到的 `career-compass-main` 重命名为 `career-compass`，放进对应目录。检查最终路径，避免多套一层文件夹。

| 工具 | 安装后的入口文件 |
| --- | --- |
| Codex | `~/.agents/skills/career-compass/SKILL.md` |
| Claude Code | `~/.claude/skills/career-compass/SKILL.md` |

Claude Code 可按 Skill 指引开展访谈。网页实时顾问使用下节列出的连接方式，安装 Skill 不会自动把 Claude 登录带到网页。

</details>

## 开启网页顾问

在网页里做完一次模拟委托，就能把作品交给 AI 顾问，直接在同一页看反馈、追问和生成建议。**只需准备一个顾问**，无需同时安装四套工具。

已经在支持本机命令的工具里安装了 Skill，可以直接说「用职业漫游开始一次深度探索，网页顾问使用 WorkBuddy Code」。想用 DeepSeek 时，把最后的名称换成「DeepSeek dsh」。

### 选择启动方式

也可以直接用下载的仓库，无需先安装 Skill。准备好 Node.js，在包含 `SKILL.md` 的文件夹打开终端。完成对应授权后，运行表中的一条命令，再打开终端显示的网址。使用期间保持终端运行，结束时按 `Ctrl+C`。

| 顾问 | 首次准备 | 启动命令 | 默认地址 |
| --- | --- | --- | --- |
| Codex | 安装 [Codex CLI](https://developers.openai.com/codex/cli/)，运行 `codex login` | `node scripts/serve.js --provider codex` | [本机 4178](http://127.0.0.1:4178/) |
| 豆包 | 安装 [豆包 CLI](https://www.npmjs.com/package/@bytedance/doubao-cli)，运行 `doubao login` 扫码 | `node scripts/serve.js --provider doubao` | [本机 4179](http://127.0.0.1:4179/) |
| WorkBuddy Code | 安装[腾讯官方 CLI](https://cloud.tencent.com.cn/document/product/1831/137000)，在终端运行 `codebuddy` 登录 | `node scripts/serve.js --provider workbuddy` | [本机 4182](http://127.0.0.1:4182/) |
| DeepSeek dsh | 准备 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 的 `dsh` 命令，在 Harness 中登录 | `node scripts/serve.js --provider dsh` | [本机 4183](http://127.0.0.1:4183/) |

macOS 也可以直接双击对应的启动器。Codex 默认用 `启动职业漫游.command`，其余三个入口分别是 `启动豆包职业漫游.command`、`启动WorkBuddy职业漫游.command` 和 `启动DeepSeek职业漫游.command`。

<details>
<summary><b>首次安装命令行工具</b></summary>

**WorkBuddy Code** 使用腾讯的 `codebuddy` 命令。已经登录 WorkBuddy 办公桌面端，首次使用命令行仍可能需要单独登录。完成登录后退出命令行对话，再运行上表中的启动命令。

```sh
npm install -g @tencent-ai/codebuddy-code
codebuddy
```

**DeepSeek dsh** 需要 0.4.0-rc.2 或更新版本。已通过 DeepSeek Harness 桌面版启用 `dsh` 的用户可以跳过安装。使用 npm 前请核对 [dsh 的 Node.js 版本要求](https://www.npmjs.com/package/@deepseek-ai/dsh)，它可能高于离线页所需的 Node.js 18。

```sh
npm install -g @deepseek-ai/dsh
dsh --version
```

**Codex**

```sh
npm install -g @openai/codex
codex login
```

**豆包** 首次使用 CLI 时可能需要重新扫码。

```sh
npm install -g @bytedance/doubao-cli --foreground-scripts
doubao login
```

</details>

### WorkBuddy 和 dsh 怎么续聊？

这两个入口使用本页近期对话，每次提问都启动独立任务。**不会接续桌面端原聊天，也不保证沿用原聊天的模型型号。** WorkBuddy Code 使用 CLI 默认型号。dsh 默认用 [DeepSeek 账号](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/llm/llm-deepseek-account/README.zh.md)和 `deepseek-flash`，登录失败时不会自动切到 API 计费。

1. 打开「进度」确认当前顾问，再点「AI 顾问 → 查看将发送的资料」检查内容。
2. 完成体验后，可以问「从我刚交的作品里，哪些能力有证据，哪些还需要再试一次？」
3. 想把建议写进手册，点「整理成手册 → 发送并分析手册」。看过分析结果后，再决定是否「采用建议，更新手册」。

这两个入口已用官方 CLI 和本机模拟服务验证页面回填，尚未用真实账号验证云端生成。

<details>
<summary><b>检查 WorkBuddy 或 dsh 连接，切换型号或端口</b></summary>

按需运行其中一条检查命令。它只检查 CLI 是否可用、参数是否兼容，不提交经历。**首次发送问题时才验证账号授权。**

```sh
node scripts/serve.js --check --provider workbuddy
node scripts/serve.js --check --provider dsh
```

- 提示找不到命令时，在启动 Skill 的同一终端运行 `codebuddy --version` 或 `dsh --version`，确认已安装并能从该终端调用。
- 端口被占用时，可在启动命令末尾加 `--port 4184`，然后打开终端显示的新网址。
- 要换顾问，先在「进度」里保存旅程，重新启动并载入档案。聊天原文不会随进度文件转移。
- [互动页说明](references/interactive.md#workbuddy-与-deepseek-dsh)介绍了如何指定型号和主动启用 dsh API 模式。请勿把密钥粘贴到网页或聊天中。

</details>

## 看实际效果

以下是公开版的实际运行截图。人物、经历和分数均为演示用的虚构案例，AI 顾问截图使用 Codex。

> 我在零售门店做了 4 年店长。上次把客流和缺货记录放在一起看，发现周末下午经常断货，就调整了补货时间。我喜欢查原因，也喜欢把生意做好。商品运营和数据分析，哪个更适合我？

### 1. 先选工作内容

在「找兴趣」里，店长选了愿意多做的「分析规律」「经营生意」，也标出了想少做的「说服沟通」。右侧画像随选择更新，觉得没说准就点「补充或纠正」。

![在场景卡片中勾选愿意做和想少做的活动，右侧同步更新个人画像](docs/screenshots/interests.png)

### 2. 交一版，接住变化，再看这份工作适不适合你

门店销售额从 2 万元降到 1.8 万元。有人提议发优惠券，店长决定先拆开进店人数和成交笔数。填完周报后才知道，试吃活动让部分顾客反复进出。**这时候，你还会直接比较两周的成交比例吗？**

![先填写两周的经营数字，再根据新的现场记录调整给门店的建议](docs/screenshots/blind.png)

<details>
<summary><b>看看 AI 顾问怎样追问这位店长</b></summary>

做完先选「想再试一次」或其他真实感受，再点「请顾问看作品」。顾问会结合这次作品和你之前的经历追问。离线时可以先核对作品，点「学一招，换个场景再试」独立做一份新任务。

> 下次遇到销售下滑，你更想花两小时核实数据、查清原因，还是制定库存调整方案、权衡缺货与积压？

![AI 顾问结合门店案例，追问更喜欢查清原因还是调整经营方案](docs/screenshots/advisor.png)

</details>

### 3. 比较现在能做什么，长期想做什么

在「看方向」点击「核对条件」，根据具体岗位的要求补充自评和依据。示例中的店长有补货和促销复盘经验，跨表查询还需要练习。按「在职转行」的权重，商品运营排在前面。

![综合推荐榜在在职转行情境下，将商品运营列为可尝试进入，数据分析师列为需先补足](docs/screenshots/comparison.png)

只把右侧权重切换成「兴趣优先」，数据分析师就升到第一位。排名变了，技能缺口还在。可以先试做一次分析，再决定是否转岗。

![切换到兴趣优先后排序翻转，页面标出权重变化的原因](docs/screenshots/interests-first.png)

### 4. 把目标变成一次小实验

在「定计划」选择每周可投入的时间，再点「生成探索手册」。这位店长得到的是一份三周试做计划，从对照岗位要求，到拆解订单和收入的变化，再到整理一页分析样稿。这里估算的是练习时间，求职周期另算。

![数据分析方向的三周试做路线，每一阶段都有任务和验收条件](docs/screenshots/timeline.png)

## 保存与复盘

- **下次接着做**　打开「进度 → 保存旅程」，下载 JSON。下次从「载入档案」恢复选择和体验记录。刷新或关闭页面前请先保存。
- **想看完整结果**　在报告页点「导出手册 → 下载手册 HTML」。下载后可独立打开，也可打印。旅程文件不包含顾问聊天原文。
- **推荐都不喜欢**　选「换掉」并告诉页面原因，或在报告中点「换一组方向」。还可以直接搜索其他岗位。

## 常见问题

**为什么有些岗位没有分数？** 页面会保留缺少证据的项目。点击岗位的「我来评价」，有实际岗位说明时再补充条件。分数只用于比较，不代表录用概率。

**页面能打开，AI 没有回复怎么办？** 确认使用的是终端显示的本机网址，终端仍在运行。打开顾问面板，点「检查本机连接」。直接双击生成的离线 HTML 只能使用本地功能。

**我的信息会发给谁？** 离线模式在本机计算。在线模式下，发送前可展开「查看将发送的资料」。模型服务可能保存会话并消耗账号额度。报告和进度文件是明文，分享前请检查个人信息。

**覆盖多少职业？** 内置 28 个领域的 224 份岗位档案和 51 份模拟委托，另有 1,687 条职业编码供检索。详见[职业索引及来源](references/catalog-sources.md)、[访谈方法](references/interview.md)和[评分与路径推演](references/decision.md)。薪资与招聘条件请结合目标地区和具体岗位核实。
