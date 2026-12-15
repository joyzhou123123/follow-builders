import assert from "node:assert/strict";
import test from "node:test";
import { parseFollowing } from "../src/following.js";

test("parses handles, names, and bios that contain pipes", () => {
  const accounts = parseFollowing(`
# comment
@poteto | lauren | builds agents
@FinanceYF5 | AI Will | 增长顾问 | AI行业分析师
poteto | duplicate | ignored
`);
  assert.equal(accounts.length, 2);
  assert.deepEqual(accounts[0], { handle: "poteto", name: "lauren", bio: "builds agents" });
  assert.equal(accounts[1].handle, "FinanceYF5");
  assert.equal(accounts[1].bio, "增长顾问 | AI行业分析师");
});

test("rejects a broken line", () => {
  assert.throws(() => parseFollowing("not a handle"), /第 1 行/);
});
