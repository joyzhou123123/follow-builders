import { join } from "node:path";
import {
  assertData,
  classify,
  countsByDirection,
  loadDefaultData,
} from "./classify.js";
import { parseFollowing } from "./following.js";
import { readFile } from "node:fs/promises";
import { catalogSources, loadMediaCatalog } from "./media.js";
import { updateOnce, watchUpdates } from "./update.js";
import { buildPacket, readNotesDocument, readPostsDocument } from "./packet.js";

const HELP = `follow-builders — 从自己的关注和四个方向准备简报草稿。不发送邮件，不改关注。

用法
  node bin/follow-builders.js check
  node bin/follow-builders.js sources [--following 导出.txt]
  node bin/follow-builders.js packet --posts 帖子.json [--following 导出.txt] [--notes 摘录.json]
  node bin/follow-builders.js update [--following 导出.txt] [--posts 帖子.json] [--notes 摘录.json] [--out 目录] [--watch 秒] [--offline]

自动更新是 update。它会拉取播客和官方博客的短摘要，并重读本地的关注导出和帖子文件。
--offline 跳过播客和博客。--watch 按间隔重跑。X 帖子仍来自本地文件，不拉取集中 feed，也不发邮件。
`;

export function parseArgs(argv) {
  const [command, ...rest] = argv;
  const opts = { command: command ?? "help", _: [] };
  for (let index = 0; index < rest.length; index += 1) {
    const token = rest[index];
    if (!token.startsWith("--")) {
      opts._.push(token);
      continue;
    }
    const key = token.slice(2);
    const next = rest[index + 1];
    if (next === undefined || next.startsWith("--")) {
      opts[key] = true;
    } else {
      opts[key] = next;
      index += 1;
    }
  }
  return opts;
}

async function followingFrom(path) {
  if (!path) return null;
  try {
    return parseFollowing(await readFile(path, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") throw new Error(`找不到关注导出：${path}`);
    throw error;
  }
}

function selection(data, accounts) {
  if (!accounts) return null;
  if (accounts.length === 0) {
    throw new Error("关注导出是空的。已停止，避免把方向内的人全部当成未关注。");
  }
  return classify(accounts, data.rosterDoc.accounts, data.reviewedDoc.accounts);
}

export async function main(argv, io = {}) {
  const log = io.stdout ?? ((line) => console.log(line));
  const err = io.stderr ?? ((line) => console.error(line));
  try {
    const opts = parseArgs(argv);
    if (opts.command === "help" || opts.command === "--help" || opts.help) {
      log(HELP.trim());
      return 0;
    }
    const data = loadDefaultData();
    if (opts.command === "check") {
      const counts = assertData(data.rosterDoc, data.reviewedDoc);
      const directions = countsByDirection(data.rosterDoc.accounts);
      const media = loadMediaCatalog();
      const names = catalogSources(media).map((source) => source.name);
      if (!names.includes("Lenny's Podcast")) {
        throw new Error("播客名单里没有 Lenny's Podcast。");
      }
      log(`名单 ${counts.roster}。已审阅排除 ${counts.reviewedOut}。工程 ${directions.engineering}，AI 产品 ${directions["ai-product"]}，设计 ${directions.design}，硬件 ${directions.hardware}。`);
      log(`播客 ${media.podcasts.length}。博客 ${media.blogs.length}。Lenny's Podcast 在播客名单里。`);
      return 0;
    }
    if (opts.command === "sources") {
      assertData(data.rosterDoc, data.reviewedDoc);
      const accounts = await followingFrom(opts.following);
      const result = accounts
        ? selection(data, accounts)
        : null;
      const included = result ? result.included : data.rosterDoc.accounts;
      for (const account of included) {
        log(`${account.direction}\t@${account.handle}\t${account.name}`);
      }
      if (result) {
        log(`# 纳入 ${result.included.length} / 导出 ${result.followCount} / 未关注 ${result.notFollowed.length} / 待审 ${result.pending.length} / 未列入 ${result.unlisted}`);
      } else {
        log(`# 纳入 ${included.length}。未提供关注导出，没有剔除已取关的人。`);
      }
      return 0;
    }
    if (opts.command === "packet") {
      if (!opts.posts) throw new Error("packet 需要 --posts。");
      assertData(data.rosterDoc, data.reviewedDoc);
      const accounts = await followingFrom(opts.following);
      const result = accounts
        ? selection(data, accounts)
        : {
            included: data.rosterDoc.accounts,
            followsChecked: false,
          };
      const posts = readPostsDocument(JSON.parse(await readFile(opts.posts, "utf8")));
      const notes = opts.notes
        ? readNotesDocument(JSON.parse(await readFile(opts.notes, "utf8")))
        : [];
      const packet = buildPacket({
        included: result.included,
        posts,
        notes,
        followsChecked: result.followsChecked,
        generatedAt: new Date().toISOString(),
      });
      log(JSON.stringify(packet));
      return 0;
    }
    if (opts.command === "update") {
      const updateOptions = {
        followingPath: opts.following,
        postsPath: opts.posts,
        notesPath: opts.notes,
        outDir: opts.out ?? join(process.cwd(), "drafts"),
        data,
        skipMedia: Boolean(opts.offline),
      };
      if (opts.watch !== undefined) {
        await watchUpdates({ ...updateOptions, watch: opts.watch }, log, err);
        return 0;
      }
      const summary = await updateOnce(updateOptions);
      log(summary.line);
      return 0;
    }
    throw new Error(`未知命令：${opts.command}\n\n${HELP.trim()}`);
  } catch (error) {
    err(error.message);
    return 1;
  }
}
