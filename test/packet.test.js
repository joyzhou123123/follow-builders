import assert from "node:assert/strict";
import test from "node:test";
import { buildPacket, PER_HANDLE, WRITING_CARD } from "../src/packet.js";

const included = [
  { handle: "poteto", name: "lauren", direction: "engineering", reason: "test" },
  { handle: "nlevin", name: "Noah Levin", direction: "design", reason: "test" },
];

test("drops posts outside the roster, duplicate ids, and the per-handle cap", () => {
  const posts = [
    { handle: "private_person", id: "p1", text: "secret follow", at: "2026-12-15T00:00:00.000Z" },
    { handle: "poteto", id: "a", text: "first", at: "2026-12-15T01:00:00.000Z" },
    { handle: "@poteto", id: "a", text: "duplicate", at: "2026-12-15T02:00:00.000Z" },
  ];
  for (let index = 0; index < PER_HANDLE + 2; index += 1) {
    posts.push({
      handle: "poteto",
      id: `extra-${index}`,
      text: `post ${index}`,
      at: `2026-12-1${index}T00:00:00.000Z`,
    });
  }
  const packet = buildPacket({
    included,
    posts,
    followsChecked: true,
    generatedAt: "2026-12-15T00:00:00.000Z",
  });
  assert.equal(packet.dedupe, "post-id-in-this-file");
  assert.equal(packet.coverage.droppedUnsourced, 1);
  assert.equal(packet.coverage.droppedDuplicate, 1);
  assert.equal(packet.coverage.kept, PER_HANDLE);
  assert.ok(packet.coverage.droppedOverCap >= 2);
  assert.ok(!JSON.stringify(packet).includes("private_person"));
  assert.ok(!JSON.stringify(packet).includes("secret follow"));
  assert.equal(JSON.stringify(packet).length, packet.tokens.chars);
  assert.equal(packet.writing, WRITING_CARD);
  assert.match(packet.writing, /14 天/);
  assert.match(packet.writing, /不发送/);
});

test("clips long text and keeps a supplied note under the excerpt cap", () => {
  const long = "word ".repeat(400);
  const packet = buildPacket({
    included,
    posts: [{ handle: "nlevin", id: "n1", text: long, at: "2026-12-15T03:00:00.000Z" }],
    notes: [{ kind: "podcast", title: "Show", source: "Example", text: "x".repeat(2000), url: "https://x.com/i/status/1" }],
    followsChecked: true,
    generatedAt: "2026-12-15T00:00:00.000Z",
  });
  assert.equal(packet.posts[0].clip, true);
  assert.ok(packet.posts[0].text.length <= 480);
  assert.ok(packet.notes[0].text.length <= 1200);
  assert.equal(packet.posts[0].url, "https://x.com/nlevin/status/n1");
});

test("same posts without a transcript are much smaller than the old payload shape", () => {
  const posts = Array.from({ length: 38 }, (_, index) => ({
    handle: "poteto",
    id: `t${index}`,
    text: "A concrete engineering note. ".repeat(12),
    at: "2026-12-15T00:00:00.000Z",
  }));
  const oldPayload = JSON.stringify(
    {
      podcasts: [{ transcript: "t".repeat(40703) }],
      x: posts,
      prompts: { summarize: "p".repeat(7245) },
    },
    null,
    2,
  );
  const packet = buildPacket({
    included,
    posts,
    followsChecked: true,
    generatedAt: "2026-12-15T00:00:00.000Z",
  });
  assert.ok(packet.tokens.chars < oldPayload.length / 5);
  assert.ok(!JSON.stringify(packet).includes("transcript"));
});
