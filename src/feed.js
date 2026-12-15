import { clipText } from "./packet.js";

const MISSING_EXCERPT = "发布方没有提供摘要。不要根据标题编对话。";

export function decodeFeedText(raw) {
  const unwrapped = String(raw).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  const sliced = unwrapped.length > 4000 ? unwrapped.slice(0, 4000) : unwrapped;
  const withoutTags = sliced.replace(/<[^>]+>/g, " ");
  return withoutTags
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/\s+/g, " ")
    .trim();
}

function tagInner(block, name) {
  const match = block.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, "i"));
  return match ? match[1] : "";
}

function firstText(block, names) {
  for (const name of names) {
    const inner = tagInner(block, name);
    if (inner.trim()) return decodeFeedText(inner);
  }
  return "";
}

function itemLink(block) {
  const atom = block.match(/<link\b[^>]*href="([^"]+)"[^>]*\/?>/i);
  if (atom && !/<link\b[^>]*>[\s\S]*<\/link>/i.test(block.slice(atom.index, atom.index + 80))) {
    return atom[1];
  }
  const plain = firstText(block, ["link"]);
  return plain;
}

function blocks(xml, tag) {
  const found = [];
  const re = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, "gi");
  let match = re.exec(xml);
  while (match) {
    found.push(match[1]);
    match = re.exec(xml);
  }
  return found;
}

export function itemsFromFeed(xml, { now, lookbackHours, limit, excerptChars, source, kind }) {
  const atom = /<feed[\s>]/i.test(xml) && /<entry[\s>]/i.test(xml);
  const chunks = blocks(xml.slice(0, 1_500_000), atom ? "entry" : "item");
  const cutoff = now.getTime() - lookbackHours * 60 * 60 * 1000;
  const parsed = [];
  for (const block of chunks) {
    const title = firstText(block, ["title"]);
    const url = itemLink(block);
    const id = firstText(block, ["guid", "id"]) || url;
    const atRaw = firstText(block, ["pubDate", "updated", "published", "dc:date"]);
    const atMs = Date.parse(atRaw);
    if (!title || !id || !Number.isFinite(atMs) || atMs < cutoff) continue;
    const summary = firstText(block, [
      "itunes:summary",
      "description",
      "summary",
      "content:encoded",
      "content",
    ]);
    const clipped = clipText(summary || MISSING_EXCERPT, excerptChars);
    parsed.push({
      kind,
      source,
      title,
      url,
      id,
      at: new Date(atMs).toISOString(),
      text: clipped.text,
      atMs,
    });
  }
  parsed.sort((a, b) => b.atMs - a.atMs);
  const seen = new Set();
  const kept = [];
  for (const item of parsed) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    const { atMs, ...note } = item;
    kept.push(note);
    if (kept.length >= limit) break;
  }
  return kept;
}
