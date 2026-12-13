import marks from "./marks.js";
import { channels, summarize, interactions } from "./model.js";
const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const fmt = (n) =>
  n == null ? "—" : n.toLocaleString("en-US", { maximumFractionDigits: 2 });
const money = (n) => (n == null ? "—" : "¥" + fmt(n));
const day = (s) =>
  s
    ? new Date(s).toLocaleDateString("sv-SE", { timeZone: "Asia/Shanghai" })
    : "—";
const ep = (e) => "EP." + String(e.episode ?? "–").padStart(2, "0");
const colors = [
  "#faafd5",
  "#c0f9fc",
  "#ddbcfb",
  "#fff39a",
  "#bdfac5",
  "#ccdcff",
  "#efdcff",
];
const online = document.body.dataset.mode === "sample";
const icon = (id) => {
  const m = marks[id],
    outline = m.stroke || id === "instagram";
  return (
    '<span class="label"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
    (m.d || m.stroke) +
    '" ' +
    (outline
      ? 'stroke="' + m.bg + '" stroke-width="2" fill="none"'
      : 'fill="' + (id === "bilibili" ? "#f7368e" : m.bg) + '"') +
    "/></svg>" +
    channels[id] +
    "</span>"
  );
};
const table = (heads, rows, cls = "") =>
  '<div class="scroll ' +
  cls +
  '"><table><thead><tr>' +
  heads
    .map(
      (h) => '<th class="' + (h === "标题" ? "text" : "") + '">' + h + "</th>",
    )
    .join("") +
  "</tr></thead><tbody>" +
  rows.join("") +
  "</tbody></table></div>";
const box = (title, html, extra = "") =>
  '<section class="panel"><div class="head"><h2>' +
  title +
  "</h2>" +
  extra +
  "</div>" +
  html +
  "</section>";
const empty = (msg) => '<div class="empty">' + msg + "</div>";
let data,
  days = 30,
  trend = [];
const platform = $("#platform");
for (const [k, v] of Object.entries(channels)) platform.add(new Option(v, k));
const path = (e) => "#review/" + encodeURIComponent(e.id);
function plot() {
  const p = $("#plot");
  if (!p || !trend.length) return;
  const w = p.clientWidth,
    h = p.clientHeight,
    l = w < 500 ? 57 : 72,
    r = w - 21,
    b = h - 26;
  const values = trend.map((f) => f.value),
    min = Math.min(...values),
    max = Math.max(...values);
  const step = Math.max(1, Math.ceil((max - min) / 5)),
    base = Math.max(0, min - Math.round(step * 0.5));
  const x = (i) =>
    l +
    (r - l) *
      (trend.length === 1
        ? 0.5
        : (Date.parse(trend[i].day) - Date.parse(trend[0].day)) /
          (Date.parse(trend.at(-1).day) - Date.parse(trend[0].day)));
  const y = (v) => b - ((v - base) / (6 * step)) * (b - 14);
  const points = values.map((v, i) => x(i) + "," + y(v)).join(" ");
  const ticks = Array.from(
    new Set(
      Array.from({ length: w < 500 ? 4 : 8 }, (_, i) =>
        Math.round((i * (trend.length - 1)) / (w < 500 ? 3 : 7)),
      ),
    ),
  );
  p.innerHTML =
    '<svg role="img" aria-label="粉丝数从 ' +
    min +
    " 到 " +
    max +
    '"><defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#d0fa48" stop-opacity=".7"/><stop offset="1" stop-color="#d0fa48" stop-opacity=".06"/></linearGradient></defs>' +
    Array.from({ length: 7 }, (_, i) => {
      const n = base + i * step,
        a = y(n);
      return (
        '<path d="M' +
        l +
        " " +
        a +
        "H" +
        (w - 4) +
        '" stroke="#858478" stroke-dasharray="2 4"/><text x="' +
        (l - 9) +
        '" y="' +
        (a + 4) +
        '" text-anchor="end">' +
        fmt(n) +
        "</text>"
      );
    }).join("") +
    '<polygon points="' +
    x(0) +
    "," +
    b +
    " " +
    points +
    " " +
    x(trend.length - 1) +
    "," +
    b +
    '" fill="url(#area)"/><path d="M' +
    l +
    " 14V" +
    b +
    "H" +
    (w - 4) +
    '" stroke="#555" fill="none"/><polyline points="' +
    points +
    '" stroke="#111" stroke-width="2.5" fill="none"/>' +
    ticks
      .map(
        (i) =>
          '<circle cx="' +
          x(i) +
          '" cy="' +
          y(values[i]) +
          '" r="4.8" fill="#d1fa46" stroke="#111" stroke-width="1.6"/><text x="' +
          x(i) +
          '" y="' +
          (h - 4) +
          '" text-anchor="middle">' +
          trend[i].day.slice(5) +
          "</text>",
      )
      .join("") +
    "</svg><output hidden></output>";
  const out = p.querySelector("output");
  p.onpointermove = (ev) => {
    const a = ev.clientX - p.getBoundingClientRect().left;
    const i = values.reduce(
      (j, _, k) => (Math.abs(x(k) - a) < Math.abs(x(j) - a) ? k : j),
      0,
    );
    out.textContent = trend[i].day + " · " + fmt(values[i]);
    out.hidden = false;
    out.style.left = Math.max(0, Math.min(w - out.offsetWidth, a - 70)) + "px";
  };
  p.onpointerleave = () => (out.hidden = true);
}
function render() {
  if (!data) return;
  const [tab, id] = location.hash.slice(1).split("/");
  const mode = ["review", "plan"].includes(tab) ? tab : "home";
  const summary = summarize(data, platform.value, days);
  const { rows, plans, gain, rank, fans, revenue, views } = summary;
  trend = summary.trend;
  $("h1").textContent = {
    home: "创作总览",
    review: "单期复盘",
    plan: "分发计划",
  }[mode];
  document
    .querySelectorAll("nav a")
    .forEach((a) =>
      a.setAttribute("aria-current", a.hash === "#" + mode ? "page" : "false"),
    );
  const c = $("#content");
  const hint = platform.value
    ? "注册和收入按整期归因，切回全部平台查看。"
    : "同一期只计算一次归因收入。未接入转化数据的期数显示为「—」。";
  const local = !online && !data.demoOnly;
  const guide = local
    ? '<a href="/p#/system">连接平台</a> 或在工程目录用 Agent 生成发布素材。'
    : "可以切换平台或返回总览。";
  if (mode === "home") {
    const stats = [
      ["播放量", fmt(views)],
      ["粉丝总数", fmt(fans)],
      ["新增粉丝 · " + days + " 天", (gain > 0 ? "+" : "") + fmt(gain)],
      ["归因收入", money(revenue)],
    ];
    const list = rows.map(
      (e) =>
        "<tr><td>" +
        ep(e) +
        '</td><td class="text"><a href="' +
        path(e) +
        '">' +
        esc(e.name) +
        "</a></td><td>" +
        day(e.publishAt || e.schedule) +
        '</td><td data-label="播放量">' +
        fmt(e.views) +
        '</td><td data-label="互动数">' +
        fmt(e.inter) +
        '</td><td data-label="注册数">' +
        fmt(e.reg) +
        '</td><td data-label="归因收入">' +
        money(e.revenue) +
        '</td><td><a aria-label="查看 ' +
        ep(e) +
        '" href="' +
        path(e) +
        '">⟶</a></td></tr>',
    );
    c.innerHTML =
      '<section class="stats">' +
      stats
        .map(
          ([k, v]) =>
            '<div class="stat">' + k + "<strong>" + v + "</strong></div>",
        )
        .join("") +
      "</section>" +
      '<div class="charts"><section class="chart panel"><div class="head"><h2>粉丝趋势</h2><div class="tabs">' +
      [7, 30]
        .map(
          (n) =>
            '<button data-days="' +
            n +
            '" class="' +
            (days === n ? "active" : "") +
            '">' +
            n +
            " 天</button>",
        )
        .join("") +
      '</div></div><div id="plot">' +
      (trend.length
        ? ""
        : '<div class="blank">还没有粉丝快照<br>登录后运行粉丝采集</div>') +
      "</div></section>" +
      box(
        "平台播放排行",
        '<div class="ranks">' +
          rank
            .map(
              ({ id, views }, i) =>
                '<div class="rank">' +
                icon(id) +
                "<div>" +
                (views
                  ? '<div class="bar" style="width:' +
                    (views / rank[0].views) * 100 +
                    "%;background:" +
                    colors[i] +
                    '"></div>'
                  : "") +
                "</div><span>" +
                fmt(views) +
                "</span></div>",
            )
            .join("") +
          "</div>",
      ) +
      "</div>" +
      box(
        "每期表现",
        rows.length
          ? table(
              [
                "期数",
                "标题",
                "发布日期",
                "播放量",
                "互动数",
                "注册数",
                "归因收入",
                "",
              ],
              list,
              "list",
            )
          : empty("暂无已发布作品。" + guide),
      ) +
      (local
        ? '<p class="note"><a href="/p#/system">系统设置</a>　<a href="/">麦田大屏</a>　<a href="https://github.com/wyu37433/nexe-studio#使用">使用说明 ↗</a></p><br>'
        : "") +
      '<p class="note">播放与互动取各期最新记录。新增粉丝按所选时段内首尾快照的差值计算。' +
      hint +
      "</p>";
    c.querySelectorAll("[data-days]").forEach(
      (b) =>
        (b.onclick = () => {
          days = Number(b.dataset.days);
          render();
        }),
    );
    plot();
  } else if (mode === "review") {
    const e = rows.find((r) => encodeURIComponent(r.id) === id) || rows[0];
    if (!e) {
      c.innerHTML = box("每期表现", empty("暂无可复盘的作品。" + guide));
      return;
    }
    c.innerHTML =
      '<div class="review"><select aria-label="选择期数" id="which"></select>' +
      (online
        ? ""
        : '<a class="dark" href="/p#/ep/' +
          encodeURIComponent(e.id) +
          '">详细档案 ↗</a>') +
      "</div>" +
      box(
        esc(e.name),
        table(
          ["平台", "播放量", "点赞", "评论", "收藏", "分享", "互动数"],
          e.tasks.map(
            (t) =>
              "<tr><td>" +
              icon(t.platform) +
              "</td>" +
              [
                t.m?.views,
                t.m?.likes,
                t.m?.comments,
                t.m?.favorites,
                t.m?.shares,
                interactions(t.m),
              ]
                .map((v) => "<td>" + fmt(v) + "</td>")
                .join("") +
              "</tr>",
          ),
        ),
      ) +
      box(
        "本期转化",
        "<p>注册人数　<b>" +
          fmt(e.reg) +
          "</b>　　 归因收入　<b>" +
          money(e.revenue) +
          '</b></p><br><p class="note">' +
          hint +
          "</p>",
      );
    for (const row of rows)
      $("#which").add(
        new Option(ep(row) + "　" + row.name, path(row), false, row === e),
      );
    $("#which").onchange = (ev) => (location.hash = ev.target.value);
  } else {
    c.innerHTML =
      (plans.length
        ? plans
            .map((e) =>
              box(
                ep(e) + "　" + esc(e.name),
                table(
                  ["平台", "任务状态", "计划时间"],
                  e.tasks.map(
                    (t) =>
                      "<tr><td>" +
                      icon(t.platform) +
                      "</td><td>" +
                      esc(t.stateCn) +
                      "</td><td>" +
                      (e.schedule
                        ? new Date(e.schedule).toLocaleString("zh-CN", {
                            timeZone: "Asia/Shanghai",
                            hour12: false,
                          })
                        : "待定") +
                      "</td></tr>",
                  ),
                ),
              ),
            )
            .join("")
        : box("待分发", empty("暂无待分发的作品。" + guide))) +
      '<p class="note">计划时间使用北京时间。填好后请在各平台核对并手动点击发布。</p>';
  }
}
async function load() {
  const res = await fetch(online ? "./sample.json" : "/api/overview", {
    cache: "no-store",
  });
  if (!res.ok) throw Error("请求失败 " + res.status);
  data = await res.json();
  $("#mode").textContent = online || data.demoOnly ? "演示数据" : "本机数据";
  $("#links").innerHTML = online
    ? '<a href="/blog/nexe-studio/">安装与使用</a>'
    : '<a href="/">麦田大屏</a><a href="/p#/calendar">日历</a><a href="/p#/convert">转化</a><a href="/p#/system">系统设置</a>';
  render();
}
platform.onchange = render;
window.onhashchange = render;
window.onresize = plot;
load().catch(
  (e) =>
    ($("#content").textContent = "加载失败，请重新打开工作台。" + e.message),
);
