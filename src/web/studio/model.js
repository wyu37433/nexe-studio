export const channels = {
  bilibili: "B 站",
  douyin: "抖音",
  xhs: "小红书",
  channels: "视频号",
  youtube: "YouTube",
  x: "X",
  instagram: "Instagram",
};
export const total = (arr, fn) => arr.reduce((s, x) => s + (fn(x) ?? 0), 0);
export const interactions = (m) =>
  m ? total(["likes", "comments", "favorites", "shares"], (k) => m[k]) : null;
export function summarize(data, platform, days) {
  const ids = platform ? [platform] : Object.keys(channels);
  const selected = (t) => ids.includes(t.platform);
  const campaigns = new Map(data.site.campaigns.map((c) => [c.campaign, c]));
  const used = new Set();
  const rows = [],
    plans = [];
  const rank = ids.map((id) => ({ id, views: null }));
  for (const e of data.episodes) {
    const tasks = e.tasks.filter(selected);
    if (!tasks.length) continue;
    const live = tasks.filter((t) => t.m || t.state === "published");
    const pending = tasks.filter(
      (t) => t.state !== "published" && t.state !== "skipped",
    );
    if (pending.length) plans.push({ ...e, tasks: pending });
    if (!live.length) continue;
    const campaign = platform
      ? null
      : (e.localTotals ??
        (e.campaign && !used.has(e.campaign)
          ? campaigns.get(e.campaign)
          : null));
    if (campaign) used.add(e.campaign);
    for (const t of live)
      if (t.m?.views != null)
        rank.find((r) => r.id === t.platform).views += t.m.views;
    const measured = live.filter((t) => t.m);
    rows.push({
      ...e,
      tasks: live,
      views: measured.length ? total(measured, (t) => t.m.views) : null,
      inter: measured.length ? total(measured, (t) => interactions(t.m)) : null,
      reg: campaign?.reg,
      revenue: campaign?.revenue,
    });
  }
  // Use a fixed cohort and carry the last known reading across missed days.
  const byDay = new Map();
  for (const f of data.followers.filter(selected))
    if (f.total != null) {
      if (!byDay.has(f.day)) byDay.set(f.day, {});
      byDay.get(f.day)[f.platform] = f.total;
    }
  const seen = {},
    series = [];
  const cohort = new Set(
    data.followers
      .filter((f) => selected(f) && f.total != null)
      .map((f) => f.platform),
  );
  for (const day of [...byDay.keys()].sort()) {
    Object.assign(seen, byDay.get(day));
    if (Object.keys(seen).length === cohort.size)
      series.push({ day, value: total(Object.values(seen), (v) => v) });
  }
  const last = series.at(-1);
  const trend = series.filter(
    (s) => Date.parse(last.day) - Date.parse(s.day) < days * 86400000,
  );
  const gain = trend.length > 1 ? last.value - trend[0].value : null;
  return {
    rows,
    plans,
    trend,
    gain,
    fans: last?.value,
    rank: rank.sort((a, b) => b.views - a.views),
    views: rows.some((e) => e.views != null)
      ? total(rows, (e) => e.views)
      : null,
    revenue: rows.some((e) => e.revenue != null)
      ? total(rows, (e) => e.revenue)
      : null,
  };
}
