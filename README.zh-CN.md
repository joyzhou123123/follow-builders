[English](README.md) | **中文**

# 追踪建造者

从**你自己的关注**和四个方向准备双语简报草稿。程序用普通的 Node.js 写成，不安装第三方包，不发邮件，不改 X 关注，也不再读取集中 feed。

四个方向：

| 方向 | 含义 |
| --- | --- |
| `ai-product` | AI 产品 |
| `design` | UX 与产品设计 |
| `hardware` | 用软件定义硬件 |
| `engineering` | 工程与编程 Agent |

写作标准在 [rules/editorial.md](rules/editorial.md)。谁能进入素材，以 [data/roster.json](data/roster.json) 为准。看过简介后仍不收的账号在 [data/reviewed-out.json](data/reviewed-out.json)。

## 来源规则

一条帖子进入草稿，必须同时满足：

1. 最新的关注导出里有这个账号。
2. `data/roster.json` 里有这个账号，并写明方向和理由。
3. 这次的帖子文件里真有这条帖子。

只被关注不够。旧的 26 人名单不再作为 X 的来源。Zara Zhang 的集中 feed 不再拉取。方向以外的关注不进简报，包括政治家、名人、品牌，以及旧的个人账号。这些句柄不写进仓库。

播客和官方博客仍然是来源，名单在 [data/media.json](data/media.json)。**Lenny's Podcast 在里面**，即使用户的旧默认名单没有这一档。

播客：Latent Space、Training Data、No Priors、Unsupervised Learning、The MAD Podcast with Matt Turck、AI & I by Every、Lenny's Podcast、How I AI、Dive Club、First of Kind。

博客：Anthropic Engineering、Claude Blog、Lenny's Newsletter、Figma Blog、OpenAI News、Google AI Blog、Meta Blog。

`update` 会拉取这些源在窗口内的新条目。播客是过去 7 天，博客是过去 72 小时。这是取材窗口，不是 14 日去重：不记录已读过的节目，窗口里的条目不会因为上一期写过就去掉。每条摘要最多 **600** 字，取发布方自己的短描述；描述很长时只留开头。不下载全文转写，也不抓整篇文章。

两处自动摘录没有恢复：Anthropic Engineering 没有 RSS，索引页也不再列出文章；Meta Blog（AI 眼镜 / MR）没有单独的 RSS，整站新闻不能当这个来源。草稿里会写出这两条，需要人工打开原页。仓库里没有另一份「官方播客」名单；上面的播客就是全部节目来源。

2026-12-15 10:51（北京时间）的导出有 **137** 个关注，核对结果是：

| | 数量 |
| --- | --- |
| 纳入 | 70 |
| 工程 / AI 产品 / 设计 / 硬件 | 23 / 23 / 14 / 10 |
| 其中已确认并已关注的工程补充账号 | 13 |
| 写入仓库的排除决定 | 33 |
| 只按类别排除、不记录句柄 | 34 |

13 个工程账号都已关注，因此纳入：`poteto`、`mitchellh`、`simonw`、`mitsuhiko`、`thorstenball`、`badlogicgames`、`dexhorthy`、`thdxr`、`zachlloydtweets`、`theo`、`addyosmani`、`shadcn`、`yetone`。

按简介单独决定、需要能复核的账号：

| 账号 | 决定 | 理由 |
| --- | --- | --- |
| @jmdenisme、@iansilber | 纳入，设计 | 分别是 Meta AI 设计总监、前 OpenAI 设计负责人。 |
| @jeffpatton | 纳入，设计 | 产品设计。简介没有写 AI，方向里的产品设计覆盖这项工作。 |
| @simonlast | 纳入，AI 产品 | 简介是在做 Notion。不放入工程补充组。帖少就在写作时跳过，不做封禁。 |
| @AnthropicAI、@OpenAI | 纳入，AI 产品 | 官方产品账号。只记已经发布、能核对的变化。 |
| @raizamrtn | 纳入，AI 产品 | NotebookLM、Google Labs，现于 Apple 做产品。 |
| @Khazix0918 | 不纳入 | 公众号栏目，简介里没有建造角色。 |
| @JustinLin610 | 不纳入 | 简介看不出四个方向中的哪一个。 |
| @huybery | 不纳入 | 简介只有前阿里 Qwen。 |
| @HamelHusain | 不纳入 | Evals 教学，不是编程 Agent 建造者。 |

另外几条不能只看简介：`shadcn`、`karpathy`、`kalinowski007` 的简介本身没有写清方向，纳入是因为对应方向已经确认。`AgentShareAI` 是产品账号，简介写明 agent workspace，只记产品事实。`saranormous` 在已确认的 AI 产品名单里，不因为她也是投资人而改判。

旧名单里、关注了、但不符合方向的，留在排除文件里。例如 @petergyang、@AmandaAskell、@alexalbert__、@garrytan、@mattturck、@zarazhangrui、@nikunj、@adityaag。

新关注**不会自动进入简报**。简介里出现明确职务（如 Head of Design、CPTO、Claude Code、编程 Agent、可穿戴）时，`update` 把它写进待审。单独出现 designer、AI、building 不会触发。确认后手工加进 `data/roster.json`。

## 不再做 14 日去重

旧规则要求对照过去 14 天的已发稿，旧程序也用 `state-feed.json` 把见过的帖子、节目和文章丢掉。两处都已去掉。

现在只做两件事：同一次帖子文件里，同一个帖子 ID 留一条；同一事件的多条材料由写稿的人合并，并写清这次新增了什么。过去 14 天写过，不是删除理由。

## 怎样省 token

旧路径每次让模型读三样东西：`prepare-digest.js` 拉下来的漂亮 JSON、五份提示词，以及大约 1.8 万字符的 `SKILL.md`。2026-12-15 当天这份 JSON 是 **77,901** 字符，约 **19,476** token（字符数 / 4，向上取整，不是模型分词器）。其中 **40,703** 字符是一篇播客全文，**7,245** 字符是提示词。再加上当时的 SKILL，模型还没开始写，上下文大约 **96,530** 字符。14 日历史不在这个数字里，以前若把已发稿也读进去，还会更多。

现在过滤在程序里做完。模型只看一个压缩包：没有全文转写，没有五份提示词，没有方向外的帖子，正文超过 480 字会截断，每个账号最多 5 条，总共最多 80 条。同一天那 38 条帖子里，13 条属于方向外账号，被丢掉。留下的 X 包是 **9,291** 字符，约 **2,323** token，大约是旧 JSON 的八分之一。只改包装、不滤来源的话，38 条是 14,793 字符；滤掉方向外的 13 条之后才到 9,291。播客和博客现在会加进同一个包，但每条摘要最多 600 字。2026-12-15 的窗口里有 16 条，合计 6,313 字符。和当天的 X 包加在一起仍远小于旧 JSON，因为那篇 40,703 字符的全文转写没有回来。

数字记在 [bench/baseline.json](bench/baseline.json)。写正文时再读 `rules/editorial.md`（约 2,579 字符）。新的 `SKILL.md` 约 975 字符。

## 自动更新

旧仓库的自动更新是 GitHub Actions：每天用 `X_BEARER_TOKEN` 抓集中名单，把 feed 提交回仓库，技能文件里还可以把结果发到邮箱。这个分支删掉了那条流水线。

现在的自动更新是本地命令。它重读关注导出和帖子文件，重算 X 名单，并拉取播客和官方博客的短摘要，然后写出草稿和压缩包。它不发邮件，不改关注，也不拉取集中的 X feed。`--offline` 只跳过播客和博客。

```bash
node bin/follow-builders.js update \
  --following ~/.follow-builders/following.txt \
  --posts ~/.follow-builders/posts.json
```

留在终端里、按间隔重跑：

```bash
node bin/follow-builders.js update --watch 3600 \
  --following ~/.follow-builders/following.txt \
  --posts ~/.follow-builders/posts.json
```

`--watch` 至少 30 秒。也可以把不带 `--watch` 的命令放进自己的 cron。两种都不发送。

X 的帖子文件要由你已有的读取器更新。本程序没有 X API 密钥，也不会去拉旧的集中 feed。没有帖子文件时，`update` 仍会拉取播客和博客摘要，并按名单写出草稿，但不会编造新闻。

没有关注导出时，程序按名单起草，并在草稿里写明「未核对关注」。它不会把名单上的人全部当成已取关。导出若是空的，命令直接失败。

待审账号出现在 `drafts/日期.pending.json`。草稿目录已加入 `.gitignore`。

## 怎么运行

需要 Node.js 20 或更新。没有 `npm install`。

```bash
npm test
node bin/follow-builders.js check
node bin/follow-builders.js sources
node bin/follow-builders.js update --posts examples/posts.json
```

`examples/posts.json` 里是一句假帖，用来看格式。

关注导出，一行一个账号：

```text
@handle | 显示名 | 简介
```

帖子文件：

```json
{
  "posts": [
    { "handle": "poteto", "id": "123", "at": "2026-12-15T07:09:00.000Z", "text": "..." }
  ]
}
```

`--notes` 仍可追加你自己准备的摘录。`kind` 是 `blog` 或 `podcast`，正文在压缩包里最多 1,200 字。自动拉取的播客和博客摘要在此之前已经裁到 600 字。

输出在 `drafts/`：

- `YYYY-MM-DD.md`：给人审的草稿。北京时间做文件名。
- `YYYY-MM-DD.packet.json`：给模型的压缩包。

`packet` 子命令把压缩包打到标准输出，不写文件。

## 测试

`npm test` 使用 Node 自带的 `node:test`。它检查来源规则、方向外帖子不会进压缩包、14 日去重不存在、空导出不会清掉名单、Lenny's Podcast 在播客名单里，以及源码不下载全文转写、不发信。GitHub Actions 在推送和拉取请求上跑同一条测试。测试不需要密钥。

## 许可证

程序本身是 MIT，见 [LICENSE](LICENSE)。

没有 npm 依赖。用到的运行时和以前移除的包，许可证写在 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。Node.js 是 MIT。测试流水线使用 `actions/checkout@v4`，也是 MIT。

## 局限

- X 的帖子不从网上拉，关注导出和帖子文件都要在本地准备。程序不改关注。
- 新关注先待审。这是为了避免个人账号被一个关键词写进新闻。
- 压缩包的 token 数是估算。
- 草稿是 Markdown。程序不生成邮件 HTML，也不发送。
- 官方账号的宣传句仍然要人来判断是不是已经上线。
- 主分支上的旧定时任务在合并前仍会运行。这个分支不合并，因此不会替主分支关掉它。
