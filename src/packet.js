export const TEXT_LIMIT = 480;
export const NOTE_LIMIT = 1200;
export const PER_HANDLE = 5;
export const MAX_POSTS = 80;

export const WRITING_CARD = [
  "草稿，不发送。键：handle 账号，id 帖子，at 发布时间，text 正文，url 链接。",
  "中文在前，英文斜体在后。标题要有主体、动作和看点。",
  "解读先写事实里的矛盾，再落到一个能检验的判断，通常两到四句。",
  "不要因为过去 14 天出现过就删掉。同帖 id 只留一条。同一事件的新进展写清新增了什么。",
  "演示、预告和已上线分开。材料里没有的事实不要写。",
  "播客和博客只有短摘要，没有全文，不要根据标题编对话。",
].join("");

export function clipText(text, limit) {
  const clean = String(text).replace(/\s+/g, " ").trim();
  if (clean.length <= limit) return { text: clean, clipped: false };
  return { text: `${clean.slice(0, limit - 1)}…`, clipped: true };
}

export function readPostsDocument(value) {
  const list = Array.isArray(value) ? value : value?.posts;
  if (!Array.isArray(list)) {
    throw new Error("帖子文件须是数组，或 { \"posts\": [] }。");
  }
  return list;
}

export function readNotesDocument(value) {
  const list = Array.isArray(value) ? value : value?.notes;
  if (!Array.isArray(list)) {
    throw new Error("摘录文件须是数组，或 { \"notes\": [] }。");
  }
  return list;
}

function stamp(value) {
  if (!value) return "";
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return "";
  return new Date(parsed).toISOString();
}

function normalizePost(raw) {
  if (!raw || typeof raw !== "object") return null;
  const handle = String(raw.handle ?? raw.h ?? "").replace(/^@/, "").trim();
  const id = String(raw.id ?? "").trim();
  const text = raw.text ?? raw.x ?? "";
  if (!handle || !id || !String(text).trim()) return null;
  const at = stamp(raw.at ?? raw.createdAt ?? raw.t);
  const url = String(raw.url ?? raw.u ?? "").trim() || `https://x.com/${handle}/status/${id}`;
  return { handle, id, at, text: String(text), url };
}

export function buildPacket({ included, posts, notes = [], followsChecked, generatedAt }) {
  const byKey = new Map(included.map((account) => [account.handle.toLowerCase(), account]));
  const coverage = {
    postsIn: posts.length,
    kept: 0,
    droppedUnsourced: 0,
    droppedDuplicate: 0,
    droppedOverCap: 0,
    droppedEmpty: 0,
    clipped: 0,
    notesIn: notes.length,
    notesKept: 0,
  };

  const normalized = [];
  for (const raw of posts) {
    const post = normalizePost(raw);
    if (!post) {
      coverage.droppedEmpty += 1;
      continue;
    }
    const account = byKey.get(post.handle.toLowerCase());
    if (!account) {
      coverage.droppedUnsourced += 1;
      continue;
    }
    normalized.push({ ...post, handle: account.handle });
  }

  normalized.sort((a, b) => {
    const at = Date.parse(a.at || "") || 0;
    const bt = Date.parse(b.at || "") || 0;
    return bt - at;
  });

  const seen = new Set();
  const deduped = [];
  for (const post of normalized) {
    if (seen.has(post.id)) {
      coverage.droppedDuplicate += 1;
      continue;
    }
    seen.add(post.id);
    deduped.push(post);
  }

  const perHandle = new Map();
  const capped = [];
  for (const post of deduped) {
    const count = perHandle.get(post.handle) ?? 0;
    if (count >= PER_HANDLE) {
      coverage.droppedOverCap += 1;
      continue;
    }
    perHandle.set(post.handle, count + 1);
    capped.push(post);
  }
  const limited = capped.slice(0, MAX_POSTS);
  coverage.droppedOverCap += capped.length - limited.length;

  const packedPosts = limited.map((post) => {
    const clipped = clipText(post.text, TEXT_LIMIT);
    if (clipped.clipped) coverage.clipped += 1;
    const item = {
      handle: post.handle,
      id: post.id,
      text: clipped.text,
      url: post.url,
    };
    if (post.at) item.at = post.at;
    if (clipped.clipped) item.clip = true;
    return item;
  });
  coverage.kept = packedPosts.length;

  const packedNotes = [];
  for (const raw of notes) {
    if (!raw || typeof raw !== "object") continue;
    const text = raw.text ?? raw.excerpt ?? "";
    if (!String(text).trim()) continue;
    const kind = raw.kind === "podcast" ? "podcast" : "blog";
    const clipped = clipText(text, NOTE_LIMIT);
    if (clipped.clipped) coverage.clipped += 1;
    const item = {
      kind,
      title: String(raw.title ?? "").slice(0, 180),
      source: String(raw.source ?? "").slice(0, 120),
      text: clipped.text,
    };
    const at = stamp(raw.at ?? raw.publishedAt);
    if (at) item.at = at;
    if (raw.url) item.url = String(raw.url);
    if (clipped.clipped) item.clip = true;
    packedNotes.push(item);
  }
  coverage.notesKept = packedNotes.length;

  const body = {
    version: 1,
    generatedAt,
    followsChecked,
    dedupe: "post-id-in-this-file",
    included: included.length,
    writing: WRITING_CARD,
    coverage,
    posts: packedPosts,
    notes: packedNotes,
  };
  return attachTokens(body);
}

function attachTokens(body) {
  let tokens = { chars: 0, approxTokens: 0, method: "chars/4" };
  let packet = { ...body, tokens };
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const chars = JSON.stringify(packet).length;
    const next = { chars, approxTokens: Math.ceil(chars / 4), method: "chars/4" };
    packet = { ...body, tokens: next };
    if (next.chars === tokens.chars && next.approxTokens === tokens.approxTokens) break;
    tokens = next;
  }
  return packet;
}
