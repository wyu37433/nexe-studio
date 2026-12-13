import { test } from "node:test";
import assert from "node:assert/strict";
import { summarize, channels } from "../src/web/studio/model.js";
globalThis.chrome = { debugger: { onDetach: { addListener() {} } } };
const { ADAPTERS } = await import("../publisher/lib/publish.js");
const tasks = [
  { platform: "x", state: "published", m: { views: 4, likes: 2 } },
  { platform: "xhs", state: "published", m: { views: 6, comments: 3 } },
  { platform: "youtube", state: "planned" },
];
const fixtures = {
  episodes: [{ campaign: "ep", tasks }],
  site: { campaigns: [{ campaign: "ep", reg: 13, revenue: 12.34 }] },
  followers: [
    { day: "2026-12-01", platform: "x", total: 10 },
    { day: "2026-12-02", platform: "x", total: 18 },
    { day: "2026-12-09", platform: "x", total: 15 },
  ],
};
test("seven dashboard platforms all have bundled adapters", () =>
  assert.deepEqual(Object.keys(ADAPTERS).sort(), Object.keys(channels).sort()));
test("summary keeps conversion at campaign scope and handles missing snapshots", () => {
  const a = summarize(fixtures, "", 30);
  assert.equal(a.views, 10);
  assert.equal(a.rows[0].inter, 5);
  assert.equal(a.revenue, 12.34);
  assert.equal(a.gain, 5);
  assert.equal(a.plans.length, 1);
  const b = summarize(fixtures, "x", 7);
  assert.equal(b.views, 4);
  assert.equal(b.gain, null);
  assert.equal(b.revenue, null);
  assert.equal(
    summarize(
      { ...fixtures, episodes: [...fixtures.episodes, ...fixtures.episodes] },
      "",
      7,
    ).revenue,
    12.34,
  );
});
test("local revenue supports cents without assigning money to one platform", () => {
  const f = {
    ...fixtures,
    episodes: [{ tasks, localTotals: { reg: 2, revenue: 9.95 } }],
  };
  assert.equal(summarize(f, "", 30).revenue, 9.95);
  assert.equal(summarize(f, "xhs", 30).revenue, null);
});
