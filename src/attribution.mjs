// Offline cumulative totals, kept apart from the optional site-sync tables.
const [id, registrations, amount] = process.argv.slice(2);
if (
  !id ||
  !/^\d+$/.test(registrations) ||
  !/^\d+(\.\d{1,2})?$/.test(amount) ||
  !Number.isSafeInteger(+registrations) ||
  +amount > 1e12
) {
  console.error("用法：node src/attribution.mjs 期ID 累计注册人数 累计收入元");
  process.exit(1);
}
const { db, getEpisode } = await import("./db.mjs");
if (!getEpisode(id))
  throw Error("找不到这一期，请用 node src/hub.mjs status 查看已登记的 ID");
db.exec(
  "CREATE TABLE IF NOT EXISTS studio_totals(episode_id TEXT PRIMARY KEY, reg INTEGER, cents INTEGER)",
);
db.prepare("INSERT OR REPLACE INTO studio_totals VALUES(?,?,?)").run(
  id,
  +registrations,
  Math.round(+amount * 100),
);
console.log("已保存本地累计值", id, "注册", registrations, "收入", amount);
db.close();
