import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { main } from "../src/cli.js";
import { loadDefaultData } from "../src/classify.js";
import { updateOnce, watchUpdates } from "../src/update.js";

test("update writes a draft and a packet without excluded text", async () => {
  const dir = await mkdtemp(join(tmpdir(), "follow-builders-"));
  const { rosterDoc } = loadDefaultData();
  const following = rosterDoc.accounts
    .map((account) => `@${account.handle} | ${account.name} | bio`)
    .concat("@private_person | A | ")
    .join("\n");
  const followingPath = join(dir, "following.txt");
  const postsPath = join(dir, "posts.json");
  await writeFile(followingPath, following);
  await writeFile(
    postsPath,
    JSON.stringify({
      posts: [
        { handle: "poteto", id: "1", text: "real note", at: "2026-12-14T16:00:00.000Z" },
        { handle: "private_person", id: "2", text: "do not aggregate", at: "2026-12-14T16:00:00.000Z" },
      ],
    }),
  );
  const summary = await updateOnce({
    followingPath,
    postsPath,
    outDir: join(dir, "out"),
    now: new Date("2026-12-14T16:00:00.000Z"),
    skipMedia: true,
  });
  const draft = await readFile(summary.draftPath, "utf8");
  const packet = JSON.parse(await readFile(summary.packetPath, "utf8"));
  assert.match(summary.draftPath, /2026-12-15\.md$/);
  assert.match(draft, /不会发送/);
  assert.match(draft, /14 天/);
  assert.match(draft, /@poteto/);
  assert.equal(draft.includes("private_person"), false);
  assert.equal(draft.includes("do not aggregate"), false);
  assert.equal(packet.posts.length, 1);
  assert.equal(packet.followsChecked, true);
  assert.match(summary.line, /不发送/);
});

test("an empty following export does not wipe the roster", async () => {
  const dir = await mkdtemp(join(tmpdir(), "follow-builders-"));
  const followingPath = join(dir, "empty.txt");
  await writeFile(followingPath, "# nothing\n");
  await assert.rejects(
    () => updateOnce({ followingPath, outDir: join(dir, "out"), now: new Date(), skipMedia: true }),
    /空的/,
  );
});

test("watch refuses a short interval", async () => {
  await assert.rejects(() => watchUpdates({ watch: "5" }), /30/);
});

test("check and help exit cleanly", async () => {
  const lines = [];
  assert.equal(await main(["check"], { stdout: (line) => lines.push(line), stderr() {} }), 0);
  assert.match(lines.join("\n"), /名单/);
  assert.equal(await main(["help"], { stdout() {}, stderr() {} }), 0);
  const errors = [];
  assert.equal(await main(["nope"], { stdout() {}, stderr: (line) => errors.push(line) }), 1);
  assert.match(errors.join("\n"), /未知命令/);
});
