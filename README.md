**English** | [中文](README.zh-CN.md)

# Follow Builders

Prepare a bilingual digest draft from **your own follows** and four directions. It is a small Node.js program with no third-party packages. It does not send email, does not change who you follow on X, and does not read a centralized feed.

| Direction | Meaning |
| --- | --- |
| `ai-product` | AI product |
| `design` | UX and product design |
| `hardware` | Software-defined hardware |
| `engineering` | Engineering and coding agents |

Writing rules: [rules/editorial.md](rules/editorial.md). The source list: [data/roster.json](data/roster.json). Accounts reviewed and left out: [data/reviewed-out.json](data/reviewed-out.json).

## Source rule

A post is eligible only when all three are true:

1. The account is in the latest following export.
2. The account is in `data/roster.json`, with a direction and a reason.
3. The post is in the posts file for this run.

A follow by itself is not enough. The old list of 26 accounts is not an X source. Zara Zhang's centralized feed is not fetched. Follows outside the four directions are not aggregated. That includes politicians, celebrities, brands, and old personal accounts. Those handles are not stored in this repository.

Podcasts and official blogs are sources again. The list is [data/media.json](data/media.json). **Lenny's Podcast is on it**, even though the old default list did not have that show.

Podcasts: Latent Space, Training Data, No Priors, Unsupervised Learning, The MAD Podcast with Matt Turck, AI & I by Every, Lenny's Podcast, How I AI, Dive Club, First of Kind.

Blogs: Anthropic Engineering, Claude Blog, Lenny's Newsletter, Figma Blog, OpenAI News, Google AI Blog, Meta Blog.

`update` fetches items inside a window: 7 days for podcasts, 72 hours for blogs. That window is not 14-day dedupe. The program does not remember which episodes it has already shown, and it does not drop an item because an earlier draft mentioned it. Each excerpt is at most **600** characters from the publisher's own summary. A long description keeps only the opening. Full transcripts and full articles are not downloaded.

Two automatic excerpts could not be restored. Anthropic Engineering has no RSS, and its index page no longer lists articles. Meta Blog, the AI glasses and MR source, has no feed of its own; the company-wide news feed is not a substitute. The draft names both so they can be checked by hand. The repository did not have a separate official-podcast list. The shows above are the podcast sources.

The export from 2026-12-15 10:51 Beijing time had **137** follows:

| | Count |
| --- | --- |
| Included | 70 |
| Engineering / AI product / design / hardware | 23 / 23 / 14 / 10 |
| Confirmed engineering accounts, all followed | 13 |
| Named exclusions stored in the repo | 33 |
| Excluded only by category, handles not stored | 34 |

The 13 engineering accounts are included because they are followed: `poteto`, `mitchellh`, `simonw`, `mitsuhiko`, `thorstenball`, `badlogicgames`, `dexhorthy`, `thdxr`, `zachlloydtweets`, `theo`, `addyosmani`, `shadcn`, `yetone`.

Decisions that need a paper trail:

| Account | Decision | Reason |
| --- | --- | --- |
| @jmdenisme, @iansilber | Include, design | Design director, Meta AI; former head of design, OpenAI. |
| @jeffpatton | Include, design | Product design. The bio does not say AI. Product design is one of the four directions. |
| @simonlast | Include, AI product | Bio says he is building Notion. He is not in the engineering supplement. Sparse posts are skipped at writing time, not banned. |
| @AnthropicAI, @OpenAI | Include, AI product | Official product accounts. Keep shipped, checkable changes only. |
| @raizamrtn | Include, AI product | NotebookLM and Google Labs; now building at Apple. |
| @Khazix0918 | Exclude | A column. The bio shows no builder role in the four directions. |
| @JustinLin610 | Exclude | The bio does not show which direction the work is in. |
| @huybery | Exclude | The bio only names a former Qwen affiliation. |
| @HamelHusain | Exclude | Evals teaching, not a coding-agent builder. |

A few inclusions are not obvious from the bio alone. `shadcn`, `karpathy`, and `kalinowski007` stay because the direction list already confirmed the role. `AgentShareAI` is a product account whose bio says it is an agent workspace; keep product facts, skip ads. `saranormous` stays on the confirmed AI-product list; also being an investor does not remove her.

Followed accounts from the old public list that do not fit a direction stay in the reviewed-out file. Examples: @petergyang, @AmandaAskell, @alexalbert__, @garrytan, @mattturck, @zarazhangrui, @nikunj, @adityaag.

A new follow is not added to the digest automatically. `update` files it under pending only when the bio names a specific role, such as Head of Design, CPTO, Claude Code, a coding agent, or a wearable. The words designer, AI, or building alone do not match. Add the account to `data/roster.json` after you agree.

## No 14-day dedupe

The old editorial rule checked 14 days of sent issues. The old generator also dropped seen posts, episodes, and articles through `state-feed.json`. Both are gone.

Two merges remain. Inside one posts file, a post id is kept once. When several items are the same event, the person writing the draft merges them and says what is new. Appearance in the last 14 days is not a reason to delete an item.

## Tokens

The old path sent the model three things: the pretty JSON from `prepare-digest.js`, five prompt files, and a SKILL of about 18,000 characters. On 2026-12-15 that JSON was **77,901** characters, about **19,476** tokens (character count divided by 4, rounded up; not a model tokenizer). **40,703** characters were one podcast transcript. **7,245** were the prompt files. With the SKILL, the context was about **96,530** characters before writing started. Fourteen days of sent mail were not in that figure. Reading them would have added more.

Filtering now happens in code. The model sees one packet: no transcript, no prompt stack, no out-of-direction posts. Post text is clipped at 480 characters, with at most 5 posts per account and 80 posts in total. Of the 38 posts in that day's feed, 13 were out of direction and were dropped. The X packet that remains is **9,291** characters, about **2,323** tokens, roughly one eighth of the old JSON. Repackaging all 38 posts without the source filter is 14,793 characters. The filter is what takes that down to 9,291. Podcast and blog excerpts are added to the same packet, at most 600 characters each. The 2026-12-15 window had 16 of them, 6,313 characters in all. Together with that day's X packet, this is still far smaller than the old JSON, because the 40,703-character transcript is not back.

The figures are in [bench/baseline.json](bench/baseline.json). The writing rules in `rules/editorial.md` are about 2,579 characters and are read when someone writes the prose. The new `SKILL.md` is about 975 characters.

## Automatic update

The old automatic update was a GitHub Action. Once a day it fetched the centralized list with `X_BEARER_TOKEN` and committed the feed. The skill could also mail the result. This branch deletes that workflow.

Automatic update is now a local command. It re-reads the following export and the posts file, rebuilds the X list, fetches short podcast and official-blog excerpts, and writes a draft plus a packet. It does not send email, change follows, or fetch the centralized X feed. `--offline` skips only the podcasts and blogs.

```bash
node bin/follow-builders.js update \
  --following ~/.follow-builders/following.txt \
  --posts ~/.follow-builders/posts.json
```

Leave it running and repeat on an interval:

```bash
node bin/follow-builders.js update --watch 3600 \
  --following ~/.follow-builders/following.txt \
  --posts ~/.follow-builders/posts.json
```

`--watch` must be at least 30 seconds. The same command without `--watch` can sit in cron. Neither form sends anything.

Your existing reader has to refresh the X posts file. This program has no X API key and will not call the old centralized feed. Without a posts file, `update` still fetches podcast and blog excerpts and writes the roster draft. It does not invent news.

Without a following export, the draft says follows were not checked. An empty export is an error, so a bad file cannot drop the whole roster.

Pending accounts are written to `drafts/<date>.pending.json`. The drafts directory is gitignored.

## Run

Node.js 20 or newer. There is no `npm install`.

```bash
npm test
node bin/follow-builders.js check
node bin/follow-builders.js sources
node bin/follow-builders.js update --posts examples/posts.json
```

`examples/posts.json` is one fake post so you can see the format.

Following export, one account per line:

```text
@handle | display name | bio
```

Posts file:

```json
{
  "posts": [
    { "handle": "poteto", "id": "123", "at": "2026-12-15T07:09:00.000Z", "text": "..." }
  ]
}
```

`--notes` can still add excerpts you prepared. `kind` is `blog` or `podcast`, and the packet clips those at 1,200 characters. Excerpts fetched for the podcast and blog list are already cut to 600 characters.

Output under `drafts/`:

- `YYYY-MM-DD.md` is the draft for a person to review. The date is Beijing time.
- `YYYY-MM-DD.packet.json` is the compact model input.

The `packet` subcommand prints that JSON to stdout and does not write a file.

## Tests

`npm test` uses Node's built-in `node:test`. The tests cover the source rule, dropping out-of-direction posts, the absence of 14-day dedupe, refusing an empty export, Lenny's Podcast staying on the podcast list, and the source not downloading transcripts or sending mail. GitHub Actions runs the same command on push and pull request. No secrets are required.

## License

The program is MIT. See [LICENSE](LICENSE).

There are no npm dependencies. The runtime, the CI action, and the packages this rewrite stopped using are listed with their licenses in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Node.js is MIT. The test workflow uses `actions/checkout@v4`, which is also MIT.

## Limits

- X posts are not fetched. The following export and the posts file have to be prepared locally. The program does not change follows.
- New follows wait in pending. A keyword must not be able to put a personal account into the news.
- The token figures are an estimate.
- The draft is Markdown. The program does not render or send HTML mail.
- A person still has to separate marketing from a shipped change on official accounts.
- The scheduled feed job on the default branch keeps running until that branch changes. This branch is not merged, so it does not turn that job off.
