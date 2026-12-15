import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  assertData,
  classify,
  classifyUnverified,
  loadDefaultData,
} from "./classify.js";
import { renderDraft, shanghaiDate } from "./draft.js";
import { parseFollowing } from "./following.js";
import { collectMedia } from "./media.js";
import { buildPacket, readNotesDocument, readPostsDocument } from "./packet.js";

async function readJsonFile(path, label) {
  let text;
  try {
    text = await readFile(path, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") throw new Error(`找不到${label}：${path}`);
    throw error;
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${label}不是合法 JSON：${path}`);
  }
}

export async function updateOnce(options = {}) {
  const now = options.now instanceof Date ? options.now : new Date();
  const data = options.data ?? loadDefaultData();
  assertData(data.rosterDoc, data.reviewedDoc);

  let result;
  if (options.followingPath) {
    let text;
    try {
      text = await readFile(options.followingPath, "utf8");
    } catch (error) {
      if (error.code === "ENOENT") throw new Error(`找不到关注导出：${options.followingPath}`);
      throw error;
    }
    const accounts = parseFollowing(text);
    if (accounts.length === 0) {
      throw new Error("关注导出是空的。已停止，避免把方向内的人全部当成未关注。");
    }
    result = classify(accounts, data.rosterDoc.accounts, data.reviewedDoc.accounts);
  } else {
    result = classifyUnverified(data.rosterDoc.accounts);
  }

  const posts = options.postsPath
    ? readPostsDocument(await readJsonFile(options.postsPath, "帖子文件"))
    : [];
  const userNotes = options.notesPath
    ? readNotesDocument(await readJsonFile(options.notesPath, "摘录文件"))
    : [];
  let media = { notes: [], gaps: [] };
  if (!options.skipMedia) {
    media = await collectMedia({ now, fetchImpl: options.fetchImpl, catalog: options.mediaCatalog });
  }
  const notes = [...media.notes, ...userNotes];

  const generatedAt = now.toISOString();
  const packet = buildPacket({
    included: result.included,
    posts,
    notes,
    followsChecked: result.followsChecked,
    generatedAt,
  });
  const day = shanghaiDate(now);
  const outDir = options.outDir;
  if (!outDir) throw new Error("缺少输出目录。");
  await mkdir(outDir, { recursive: true });
  const packetName = `${day}.packet.json`;
  const draftPath = join(outDir, `${day}.md`);
  const packetPath = join(outDir, packetName);
  const draft = renderDraft({
    result,
    packet,
    day,
    packetName,
    mediaGaps: media.gaps,
    mediaSkipped: Boolean(options.skipMedia),
  });
  await writeFile(draftPath, draft, "utf8");
  await writeFile(packetPath, JSON.stringify(packet), "utf8");

  let pendingPath = null;
  if (result.pending.length > 0) {
    pendingPath = join(outDir, `${day}.pending.json`);
    await writeFile(pendingPath, `${JSON.stringify(result.pending, null, 2)}\n`, "utf8");
  }

  const line = `草稿 ${draftPath} · 纳入 ${result.included.length} · 帖子 ${packet.coverage.kept} · 摘录 ${packet.coverage.notesKept} · 约 ${packet.tokens.approxTokens} token · 不发送`;
  return { draftPath, packetPath, pendingPath, packet, result, line };
}

export async function watchUpdates(options, log = console.log, onError = console.error) {
  const seconds = Number(options.watch);
  if (!Number.isFinite(seconds) || seconds < 30) {
    throw new Error("--watch 至少 30 秒。自动更新只重写本地草稿，不发送。");
  }
  const once = async () => {
    const summary = await updateOnce(options);
    log(summary.line);
  };
  await once();
  const timer = setInterval(() => {
    once().catch((error) => onError(error.message));
  }, seconds * 1000);
  return new Promise((resolve) => {
    process.once("SIGINT", () => {
      clearInterval(timer);
      resolve();
    });
  });
}
