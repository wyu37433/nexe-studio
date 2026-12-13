// First start creates a private, loopback-only configuration. No browser automation or accounts required.
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
const root = path.resolve(import.meta.dirname, "..");
const file = path.join(root, "config.json");
if (!fs.existsSync(file)) {
  const { manual, batches, disabled, schedules } = JSON.parse(
    fs.readFileSync(path.join(root, "config.example.json")),
  );
  const config = {
    name: "NEXE 创作台",
    rootPath: path.join(root, "projects"),
    plugin: "local",
    pluginDir: path.join(root, "publisher"),
    driver: "direct",
    chromePort: 19333,
    chromeProfile: path.join(root, "chrome-profile"),
    learnLinks: false,
    keepAlive: [],
    manual,
    auto: [],
    batches,
    disabled,
    schedules,
    sampleHours: 6,
    web: {
      host: "127.0.0.1",
      port: 19781,
      key: randomBytes(24).toString("hex"),
    },
  };
  fs.mkdirSync(config.rootPath, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(config, null, 2), {
    flag: "wx",
    mode: 0o600,
  });
}
process.env.MAITIAN_CONFIG = file;
const { config } = await import("./feishu.mjs");
await import("./followers.mjs");
const { startWeb } = await import("./web.mjs");
const server = startWeb();
console.log(
  "NEXE · 访问口令见本地 config.json 的 web.key。首次启动可用 npm start -- --open 自动打开。",
);
if (process.argv.includes("--open")) {
  const url =
    "http://127.0.0.1:" +
    config.web.port +
    "/?key=" +
    encodeURIComponent(config.web.key);
  const exe =
    { darwin: "open", win32: "explorer.exe" }[process.platform] || "xdg-open";
  server.once("listening", () =>
    spawn(exe, [url], { stdio: "ignore" }).on("error", () =>
      console.error("请手动打开本地工作台"),
    ),
  );
}
