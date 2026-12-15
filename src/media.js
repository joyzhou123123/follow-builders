import { join } from "node:path";
import { ROOT, loadJson } from "./classify.js";
import { itemsFromFeed } from "./feed.js";

export function loadMediaCatalog() {
  return loadJson(join(ROOT, "data", "media.json"));
}

export function catalogSources(catalog) {
  return [...catalog.podcasts, ...catalog.blogs];
}

async function readSource(source, { fetchImpl, now, excerptChars }) {
  if (!source.rssUrl) {
    return { notes: [], gap: { name: source.name, reason: source.gap || "没有 RSS。" } };
  }
  try {
    const response = await fetchImpl(source.rssUrl, {
      headers: {
        "User-Agent": "follow-builders/2",
        Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, */*",
      },
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) {
      return { notes: [], gap: { name: source.name, reason: `HTTP ${response.status}` } };
    }
    const xml = await response.text();
    return {
      notes: itemsFromFeed(xml, {
        now,
        lookbackHours: source.lookbackHours,
        limit: source.limit,
        excerptChars,
        source: source.name,
        kind: source.kind,
      }),
      gap: null,
    };
  } catch (error) {
    return { notes: [], gap: { name: source.name, reason: error.message } };
  }
}

export async function collectMedia({ catalog, now = new Date(), fetchImpl = globalThis.fetch } = {}) {
  const list = catalog ?? loadMediaCatalog();
  const excerptChars = list.excerptChars;
  const results = await Promise.all(
    catalogSources(list).map((source) => readSource(source, { fetchImpl, now, excerptChars })),
  );
  const notes = [];
  const gaps = [];
  const seen = new Set();
  for (const result of results) {
    if (result.gap) gaps.push(result.gap);
    for (const note of result.notes) {
      const key = note.url || note.id;
      if (seen.has(key)) continue;
      seen.add(key);
      notes.push(note);
    }
  }
  return { notes, gaps };
}
