import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { ROOT } from "../src/classify.js";

const FORBIDDEN = [
  "zarazhangrui",
  "api.x.com",
  "api.twitter.com",
  "api.telegram.org",
  "X_BEARER_TOKEN",
  "RESEND_API_KEY",
  "nodemailer",
  "proper-lockfile",
  "from 'dotenv'",
  "from \"dotenv\"",
  "node-fetch",
  "fetch(",
];

async function sourceFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await sourceFiles(path)));
    else if (entry.name.endsWith(".js")) files.push(path);
  }
  return files;
}

test("the program does not fetch feeds or send messages", async () => {
  const files = [
    ...(await sourceFiles(join(ROOT, "src"))),
    ...(await sourceFiles(join(ROOT, "bin"))),
  ];
  assert.ok(files.length >= 5);
  for (const file of files) {
    const text = await readFile(file, "utf8");
    for (const needle of FORBIDDEN) {
      assert.equal(text.includes(needle), false, `${file} contains ${needle}`);
    }
  }
});
