import assert from "node:assert/strict";
import test from "node:test";
import {
  assertData,
  classify,
  countsByDirection,
  loadDefaultData,
  loadJson,
} from "../src/classify.js";
import { join } from "node:path";
import { ROOT } from "../src/classify.js";

const ENGINEERING = [
  "poteto",
  "mitchellh",
  "simonw",
  "mitsuhiko",
  "thorstenball",
  "badlogicgames",
  "dexhorthy",
  "thdxr",
  "zachlloydtweets",
  "theo",
  "addyosmani",
  "shadcn",
  "yetone",
];

const INCLUDED_EXTRAS = [
  "jmdenisme",
  "iansilber",
  "jeffpatton",
  "simonlast",
  "AnthropicAI",
  "raizamrtn",
  "OpenAI",
];

const REVIEWED_EXTRAS = ["Khazix0918", "JustinLin610", "huybery", "HamelHusain"];

test("roster and reviewed-out decisions stay disjoint and complete", () => {
  const { rosterDoc, reviewedDoc } = loadDefaultData();
  const counts = assertData(rosterDoc, reviewedDoc);
  const snapshot = loadJson(join(ROOT, "data", "snapshot.json"));
  assert.equal(counts.roster, snapshot.included);
  assert.equal(counts.reviewedOut, snapshot.reviewedOutListed);
  assert.equal(
    snapshot.followCount,
    snapshot.included + snapshot.reviewedOutListed + snapshot.unlistedExclusions,
  );
  assert.deepEqual(countsByDirection(rosterDoc.accounts), snapshot.directions);

  const roster = new Map(rosterDoc.accounts.map((account) => [account.handle.toLowerCase(), account]));
  for (const handle of ENGINEERING) {
    assert.equal(roster.get(handle.toLowerCase())?.direction, "engineering", handle);
  }
  for (const handle of INCLUDED_EXTRAS) {
    assert.ok(roster.has(handle.toLowerCase()), handle);
  }
  const reviewed = new Set(reviewedDoc.accounts.map((account) => account.handle.toLowerCase()));
  for (const handle of REVIEWED_EXTRAS) {
    assert.ok(reviewed.has(handle.toLowerCase()), handle);
  }
});

test("a personal follow stays unlisted and a direction-like new follow stays pending", () => {
  const { rosterDoc, reviewedDoc } = loadDefaultData();
  const accounts = [
    ...rosterDoc.accounts.map((account) => ({
      handle: account.handle,
      name: account.name,
      bio: "exported",
    })),
    { handle: "private_person", name: "A", bio: "" },
    { handle: "newdesign", name: "A", bio: "Head of Design at Example" },
    { handle: "Khazix0918", name: "数字生命卡兹克", bio: "公众号：数字生命卡兹克" },
  ];
  const result = classify(accounts, rosterDoc.accounts, reviewedDoc.accounts);
  assert.equal(result.included.length, rosterDoc.accounts.length);
  assert.equal(result.notFollowed.length, 0);
  assert.equal(result.unlisted, 1);
  assert.deepEqual(result.pending.map((account) => account.handle), ["newdesign"]);
  assert.equal(result.reviewedCount, 1);
  assert.ok(!result.included.some((account) => account.handle === "Khazix0918"));
});

test("unfollowing drops a roster account for this run only", () => {
  const { rosterDoc, reviewedDoc } = loadDefaultData();
  const accounts = rosterDoc.accounts
    .filter((account) => account.handle !== "poteto")
    .map((account) => ({ handle: account.handle, name: account.name, bio: "" }));
  const result = classify(accounts, rosterDoc.accounts, reviewedDoc.accounts);
  assert.ok(!result.included.some((account) => account.handle === "poteto"));
  assert.deepEqual(
    result.notFollowed.map((account) => account.handle),
    ["poteto"],
  );
});
