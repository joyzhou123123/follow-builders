---
name: follow-builders
description: Prepare a draft builder digest from the user's own follows and four directions. Drafts only. Never send email. Never change X follows. Never read a centralized follow-builders feed.
---

# Follow Builders

Run the program. Do not reimplement it in the prompt.

```bash
node bin/follow-builders.js update --following <export.txt> --posts <posts.json>
```

- Read `rules/editorial.md` only when turning `drafts/*.packet.json` into prose.
- The packet is the model input. Do not also paste the following export, excluded accounts, or a transcript.
- Podcast and official-blog excerpts in the packet are already clipped. Do not fetch transcripts or full articles. Lenny's Podcast stays on the source list.
- Do not send email, Telegram, or any other message.
- Do not follow, unfollow, or otherwise change X accounts.
- Do not fetch `zarazhangrui/follow-builders` or any other centralized feed.
- A story is not dropped because it appeared in the last 14 days.
- If `drafts/*.pending.json` exists, show it to the user. Do not add those accounts to the digest until they are in `data/roster.json`.
