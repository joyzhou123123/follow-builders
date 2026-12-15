// Parse a local following export. The program never calls X to read or change follows.

export function parseFollowing(text) {
  if (typeof text !== "string") {
    throw new Error("关注导出必须是文本。");
  }
  const accounts = [];
  const seen = new Set();
  const lines = text.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (!line || line.startsWith("#")) continue;
    const parts = line.split(" | ");
    let handle = parts[0].trim();
    if (handle.startsWith("@")) handle = handle.slice(1).trim();
    if (!handle || !/^[\w]+$/.test(handle)) {
      throw new Error(`第 ${index + 1} 行不是「@账号 | 显示名 | 简介」：${line.slice(0, 80)}`);
    }
    const key = handle.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    accounts.push({
      handle,
      name: (parts[1] ?? "").trim(),
      bio: parts.slice(2).join(" | ").trim(),
    });
  }
  return accounts;
}
