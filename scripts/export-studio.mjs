// Export the standalone, read-only website with synthetic data only. No config or database access.
import fs from "node:fs";
import path from "node:path";
import { channels } from "../src/web/studio/model.js";
const src = path.resolve(import.meta.dirname, "../src/web/studio");
const dest = path.resolve(process.argv[2] || "demo/site");
fs.mkdirSync(dest, { recursive: true });
for (const f of ["marks.js", "model.js", "studio.css", "studio.js"])
  fs.copyFileSync(path.join(src, f), path.join(dest, f));
fs.writeFileSync(
  path.join(dest, "index.html"),
  fs
    .readFileSync(path.join(src, "index.html"), "utf8")
    .replace("<body>", '<body data-mode="sample">'),
);
const episodes = [],
  followers = [],
  campaigns = [];
const titles = [
  "用 AI 做一支产品宣传片",
  "一个人的内容工作流｜选题到分发",
  "用 AI 读财报，先看哪三个数字？",
  "给爸妈做一个防诈骗助手",
  "我的 Agent 记忆管理法",
  "10 个 Bot 组成的编辑部｜我用 AI 重做了一期视频",
  "把群聊整理成一页周报",
  "AI 剪辑实测｜六款工具横评",
];
const date = (offset) =>
  new Date(Date.UTC(2026, 11, 12 + offset, 10)).toISOString();
const ids = Object.keys(channels);
for (let i = 0; i < 8; i++) {
  const campaign = "demo-" + (i + 1);
  const tasks = ids.map((platform, j) => {
    const views = Math.round(
      [635000, 405000, 285000, 183000, 174000, 95000, 58000][j] *
        [0.07, 0.1, 0.14, 0.19, 0.23, 0.27][i] *
        (1 + Math.sin(i * 36 + j * 4) * 0.23),
    );
    if (i >= 6)
      return {
        platform,
        state: i === 7 ? "planned" : "awaiting_user",
        stateCn: i === 7 ? "计划中" : "待你点发布",
      };
    return {
      platform,
      state: "published",
      stateCn: "已发布",
      m: {
        views,
        likes: Math.round(views * 0.034),
        comments: Math.round(views * 0.005),
        favorites: Math.round(views * 0.012),
        shares: Math.round(views * 0.003),
      },
    };
  });
  episodes.unshift({
    id: campaign,
    episode: i + 1,
    name: titles[i],
    campaign,
    tasks,
    schedule: date((i - 5) * 4),
  });
  if (i < 6)
    campaigns.push({
      campaign,
      reg: [248, 456, 533, 946, 1251, 1842][i],
      revenue: [1230, 3700, 5270, 8420, 9860, 12680][i],
    });
}
ids.forEach((platform, j) => {
  let total = [43000, 28000, 23000, 12500, 8400, 3900, 1800][j];
  for (let i = 0; i < 30; i++) {
    total += Math.round(
      (8 - j) * 6.8 * (0.65 + i / 35 + Math.cos(i + j) * 0.23),
    );
    followers.push({ day: date(i - 29).slice(0, 10), platform, total });
  }
});
fs.writeFileSync(
  path.join(dest, "sample.json"),
  JSON.stringify({ episodes, followers, site: { campaigns } }),
);
