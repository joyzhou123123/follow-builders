import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const DIRECTIONS = ["engineering", "ai-product", "design", "hardware"];

// Narrow on purpose. A loose word such as "designer" or "AI" would file personal follows for review.
const PENDING_CUES = [
  /claude code/i,
  /coding agent/i,
  /编程\s*agent/i,
  /编码\s*agent/i,
  /head of design/i,
  /vp design/i,
  /design director/i,
  /产品设计/,
  /设计总监/,
  /head of product/i,
  /head of ai/i,
  /\bcpto\b/i,
  /\bcpo\b/i,
  /wearable/i,
  /humanoid/i,
];

export function loadJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

export function loadDefaultData() {
  return {
    rosterDoc: loadJson(join(ROOT, "data", "roster.json")),
    reviewedDoc: loadJson(join(ROOT, "data", "reviewed-out.json")),
  };
}

export function assertData(rosterDoc, reviewedDoc) {
  const errors = [];
  const seen = new Set();
  if (!Array.isArray(rosterDoc?.accounts)) errors.push("名单缺少 accounts。");
  if (!Array.isArray(reviewedDoc?.accounts)) errors.push("排除名单缺少 accounts。");
  for (const account of rosterDoc?.accounts ?? []) {
    const key = String(account.handle ?? "").toLowerCase();
    if (!key) errors.push("名单里有空账号。");
    if (seen.has(key)) errors.push(`名单重复：${account.handle}`);
    seen.add(key);
    if (!DIRECTIONS.includes(account.direction)) {
      errors.push(`方向无效：${account.handle}`);
    }
    if (!account.name || !account.reason) errors.push(`名单缺名字或理由：${account.handle}`);
  }
  for (const account of reviewedDoc?.accounts ?? []) {
    const key = String(account.handle ?? "").toLowerCase();
    if (!key || !account.reason) errors.push(`排除名单缺账号或理由：${account.handle}`);
    if (seen.has(key)) errors.push(`同一账号又纳入又排除：${account.handle}`);
  }
  if (errors.length > 0) throw new Error(errors.join("\n"));
  return {
    roster: rosterDoc.accounts.length,
    reviewedOut: reviewedDoc.accounts.length,
  };
}

function indexByHandle(list) {
  const map = new Map();
  for (const item of list) map.set(item.handle.toLowerCase(), item);
  return map;
}

export function countsByDirection(accounts) {
  const counts = Object.fromEntries(DIRECTIONS.map((direction) => [direction, 0]));
  for (const account of accounts) counts[account.direction] += 1;
  return counts;
}

function hasPendingCue(account) {
  const blob = `${account.name}\n${account.bio}`;
  return PENDING_CUES.some((pattern) => pattern.test(blob));
}

export function classify(accounts, roster, reviewedOut) {
  const followed = indexByHandle(accounts);
  const rosterMap = indexByHandle(roster);
  const reviewedMap = indexByHandle(reviewedOut);
  const included = [];
  const notFollowed = [];

  for (const entry of roster) {
    const live = followed.get(entry.handle.toLowerCase());
    if (!live) {
      notFollowed.push({
        handle: entry.handle,
        name: entry.name,
        direction: entry.direction,
      });
      continue;
    }
    included.push({
      handle: entry.handle,
      name: live.name || entry.name,
      direction: entry.direction,
      reason: entry.reason,
    });
  }

  const pending = [];
  const reviewed = [];
  let unlisted = 0;
  for (const account of accounts) {
    const key = account.handle.toLowerCase();
    if (rosterMap.has(key)) continue;
    const decision = reviewedMap.get(key);
    if (decision) {
      reviewed.push({
        handle: decision.handle,
        name: account.name || decision.name,
        reason: decision.reason,
      });
      continue;
    }
    if (hasPendingCue(account)) {
      pending.push({ handle: account.handle, name: account.name, bio: account.bio });
      continue;
    }
    unlisted += 1;
  }

  return {
    followsChecked: true,
    followCount: accounts.length,
    included,
    notFollowed,
    pending,
    reviewedCount: reviewed.length,
    unlisted,
    directions: countsByDirection(included),
  };
}

export function classifyUnverified(roster) {
  const included = roster.map((entry) => ({
    handle: entry.handle,
    name: entry.name,
    direction: entry.direction,
    reason: entry.reason,
  }));
  return {
    followsChecked: false,
    followCount: null,
    included,
    notFollowed: [],
    pending: [],
    reviewedCount: null,
    unlisted: null,
    directions: countsByDirection(included),
  };
}
