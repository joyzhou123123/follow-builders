import assert from "node:assert/strict";
import test from "node:test";
import { loadJson, ROOT } from "../src/classify.js";
import { join } from "node:path";

test("the recorded payload is smaller than the old prepare-digest payload", () => {
  const baseline = loadJson(join(ROOT, "bench", "baseline.json"));
  assert.ok(baseline.newPacketChars * 5 < baseline.oldPrepareDigestPrettyChars);
  assert.equal(baseline.newPacketPostsKept + baseline.newPacketPostsDroppedAsOutOfDirection, 38);
  assert.ok(baseline.oldTranscriptChars > baseline.newPacketChars);
});
