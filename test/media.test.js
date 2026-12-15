import assert from "node:assert/strict";
import test from "node:test";
import { itemsFromFeed } from "../src/feed.js";
import { catalogSources, collectMedia, loadMediaCatalog } from "../src/media.js";

const NOW = new Date("2026-12-15T00:00:00.000Z");

test("the catalog keeps Lenny's Podcast and the historical shows and blogs", () => {
  const catalog = loadMediaCatalog();
  const names = catalogSources(catalog).map((source) => source.name);
  for (const name of [
    "Latent Space",
    "Training Data",
    "No Priors",
    "Unsupervised Learning",
    "The MAD Podcast with Matt Turck",
    "AI & I by Every",
    "Lenny's Podcast",
    "How I AI",
    "Dive Club",
    "First of Kind",
    "Anthropic Engineering",
    "Claude Blog",
    "Lenny's Newsletter",
    "Figma Blog",
    "OpenAI News",
    "Google AI Blog",
    "Meta Blog",
  ]) {
    assert.ok(names.includes(name), name);
  }
  assert.equal(catalog.podcasts.find((show) => show.name === "Lenny's Podcast").rssUrl.includes("10845.rss"), true);
  assert.equal(catalog.blogs.find((blog) => blog.name === "Anthropic Engineering").rssUrl, null);
  assert.equal(catalog.blogs.find((blog) => blog.name === "Meta Blog").rssUrl, null);
});

test("feed items become short excerpts and old episodes stay out of the window", () => {
  const long = `show notes ${"word ".repeat(400)} TRANSCRIPT-TAIL`;
  const xml = `<?xml version="1.0"?>
<rss><channel>
  <item>
    <title><![CDATA[Lenny talks to a PM]]></title>
    <link>https://www.lennysnewsletter.com/p/example</link>
    <guid>lenny-1</guid>
    <pubDate>Mon, 14 Dec 2026 12:00:00 GMT</pubDate>
    <description><![CDATA[${long}]]></description>
  </item>
  <item>
    <title>Old episode</title>
    <link>https://example.com/old</link>
    <guid>old-1</guid>
    <pubDate>Mon, 01 Dec 2026 12:00:00 GMT</pubDate>
    <description>too old</description>
  </item>
</channel></rss>`;
  const notes = itemsFromFeed(xml, {
    now: NOW,
    lookbackHours: 168,
    limit: 2,
    excerptChars: 600,
    source: "Lenny's Podcast",
    kind: "podcast",
  });
  assert.equal(notes.length, 1);
  assert.equal(notes[0].source, "Lenny's Podcast");
  assert.ok(notes[0].text.length <= 600);
  assert.equal(notes[0].text.includes("TRANSCRIPT-TAIL"), false);
  assert.equal(JSON.stringify(notes).includes("too old"), false);
});

test("atom blogs and sources without a feed are reported, not invented", async () => {
  const xml = `<?xml version="1.0"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <title>Figma ships a design tool</title>
    <id>figma-1</id>
    <updated>2026-12-14T20:21:00.000Z</updated>
    <link href="https://www.figma.com/blog/example/"/>
    <summary>A short summary of the post.</summary>
  </entry>
</feed>`;
  const catalog = {
    excerptChars: 600,
    podcasts: [],
    blogs: [
      { name: "Figma Blog", kind: "blog", rssUrl: "https://figma.example/feed", lookbackHours: 72, limit: 2 },
      { name: "Meta Blog", kind: "blog", rssUrl: null, gap: "没有单独的 RSS。", lookbackHours: 72, limit: 2 },
    ],
  };
  const { notes, gaps } = await collectMedia({
    catalog,
    now: NOW,
    fetchImpl: async () => ({ ok: true, async text() { return xml; } }),
  });
  assert.equal(notes.length, 1);
  assert.equal(notes[0].text, "A short summary of the post.");
  assert.deepEqual(gaps, [{ name: "Meta Blog", reason: "没有单独的 RSS。" }]);
});
