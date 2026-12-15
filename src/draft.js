import { DIRECTIONS } from "./classify.js";

const DIRECTION_LABEL = {
  engineering: "工程",
  "ai-product": "AI 产品",
  design: "设计",
  hardware: "硬件",
};

export function shanghaiDate(date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function handlesFor(included, direction) {
  return included
    .filter((account) => account.direction === direction)
    .map((account) => account.handle)
    .sort((a, b) => a.localeCompare(b));
}

export function renderDraft({ result, packet, day, packetName, mediaGaps = [], mediaSkipped = false }) {
  const lines = [];
  lines.push(`# 草稿 ${day}`);
  lines.push("");
  lines.push("状态：待审核。这不是邮件。程序不会发送，也不会改动 X 上的关注。");
  lines.push("");
  if (result.followsChecked) {
    lines.push(`关注核对：用了本地导出，共 ${result.followCount} 个账号。`);
    lines.push(`纳入 ${result.included.length}。已审阅排除 ${result.reviewedCount}。未写入仓库的其他关注 ${result.unlisted}。待审 ${result.pending.length}。`);
  } else {
    lines.push("关注核对：没有提供导出。本次按名单起草，不能发现已经取关的人，也不会扩大名单。");
    lines.push(`纳入 ${result.included.length}。待审 0。`);
  }
  const directionBits = DIRECTIONS.map(
    (direction) => `${DIRECTION_LABEL[direction]} ${result.directions[direction]}`,
  );
  lines.push(`方向：${directionBits.join("，")}。`);
  lines.push("去重：只去掉本次素材里重复的帖子 ID。不因为过去 14 天写过就删掉。");
  lines.push("");
  lines.push("## 待审");
  lines.push("");
  if (result.pending.length === 0) {
    lines.push("无。新关注不会直接进入简报。简介明确像某个方向时，才出现在这里，确认后才加入 data/roster.json。");
  } else {
    lines.push("下面这些账号还不是来源。确认符合方向后，再加进 data/roster.json。");
    lines.push("");
    for (const account of result.pending) {
      lines.push(`- @${account.handle}｜${account.name || "无显示名"}｜${account.bio || "无简介"}`);
    }
  }
  lines.push("");
  lines.push("## 名单上但这次导出里没有");
  lines.push("");
  if (!result.followsChecked) {
    lines.push("未核对。");
  } else if (result.notFollowed.length === 0) {
    lines.push("无。");
  } else {
    for (const account of result.notFollowed) {
      lines.push(`- @${account.handle}（${DIRECTION_LABEL[account.direction]}）`);
    }
  }
  lines.push("");
  lines.push("## 素材");
  lines.push("");
  const withPosts = new Set(packet.posts.map((post) => post.handle));
  if (packet.posts.length === 0 && packet.notes.length === 0) {
    lines.push("这次没有帖子或摘录。下方名单仍是方向内的账号，方便核对有没有漏采。");
    lines.push("");
  }
  let currentHandle = "";
  for (const post of packet.posts) {
    if (post.handle !== currentHandle) {
      currentHandle = post.handle;
      const account = result.included.find((item) => item.handle === post.handle);
      const label = account ? DIRECTION_LABEL[account.direction] : "";
      lines.push(`### ${label} · @${post.handle}${account?.name ? ` · ${account.name}` : ""}`);
      lines.push("");
    }
    lines.push(`- ${post.at || "无发布时间"} \`${post.id}\`${post.clip ? "（正文已截断）" : ""}`);
    lines.push("");
    lines.push(post.text);
    lines.push("");
    lines.push(post.url);
    lines.push("");
  }
  if (mediaSkipped) {
    lines.push("播客和官方博客这次没有拉取。");
    lines.push("");
  }
  for (const note of packet.notes) {
    const label = note.kind === "podcast" ? "播客摘录" : "博客摘录";
    lines.push(`### ${label} · ${note.source || "未命名"} · ${note.title || "无标题"}`);
    lines.push("");
    lines.push(note.text);
    lines.push("");
    if (note.url) lines.push(note.url);
    lines.push("");
  }
  lines.push("## 本次没有帖子的方向内账号");
  lines.push("");
  for (const direction of DIRECTIONS) {
    const idle = handlesFor(result.included, direction).filter((handle) => !withPosts.has(handle));
    lines.push(`- ${DIRECTION_LABEL[direction]}：${idle.length === 0 ? "无" : idle.map((handle) => `@${handle}`).join("、")}`);
  }
  lines.push("");
  lines.push("## 没能自动取到的播客或博客");
  lines.push("");
  if (mediaSkipped) {
    lines.push("未拉取。");
  } else if (mediaGaps.length === 0) {
    lines.push("无。");
  } else {
    for (const gap of mediaGaps) {
      lines.push(`- ${gap.name}：${gap.reason}`);
    }
  }
  lines.push("");
  lines.push("## 模型素材");
  lines.push("");
  lines.push(`\`${packetName}\`：${packet.tokens.chars} 字符，约 ${packet.tokens.approxTokens} token（${packet.tokens.method}）。`);
  lines.push(`保留帖子 ${packet.coverage.kept}，丢掉方向外 ${packet.coverage.droppedUnsourced}，重复 ID ${packet.coverage.droppedDuplicate}，超出条数上限 ${packet.coverage.droppedOverCap}，截断 ${packet.coverage.clipped}。`);
  lines.push("写作规则在 rules/editorial.md。中文在前，英文斜体在后。");
  lines.push("");
  return `${lines.join("\n")}\n`;
}
