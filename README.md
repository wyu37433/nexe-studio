# NEXE 创作台

面向个人视频创作者的七平台工作台，基于麦当 mdldm 的 [麦田](https://github.com/CzzzzzzJ/mdldm-maitian) 与 [麦田发布助手](https://github.com/CzzzzzzJ/mdldm-maitian-publisher) 二次开发。支持 B 站、抖音、小红书、视频号、YouTube、X、Instagram。

[互动演示](https://guangtouqiang.lat/nexe-studio/) · [图文教程](https://guangtouqiang.lat/blog/nexe-studio/) · [下载 ZIP](https://github.com/wyu37433/nexe-studio/archive/refs/heads/main.zip)

![演示数据 · NEXE 创作台](docs/studio.png)

## 这版改了什么

- **同屏复盘**。播放排行、粉丝净增、逐期互动和收入在同一页。点击标题看单期，或打开分发计划检查哪些平台还在等你确认。
- **手动发布**。七个平台只上传和填表。去掉中控自动提交和补提交入口，禁用 X 长文自动调度。即使旧配置保留了 auto 也要本人点发布。
- **离线记账**。没有站点 API 时也能为每期登记累计注册和收入。激活站点同步后只读同步结果，避免重复计算。
- **本地运行**。内置公开版发布助手 0.5.1 的适配器和 Agent 工作流，无需下载远端安装脚本。访客看到的静态版只用合成数据。

## 启动

使用 Node.js 24、桌面版 Google Chrome，推荐 macOS。Windows 请用终端命令，未在 Windows 实机验收。工作台没有 npm 运行依赖。

```bash
git clone https://github.com/wyu37433/nexe-studio.git
cd nexe-studio
npm start -- --open
```

Mac 可在解压后双击「启动创作台.command」。首次启动在项目内创建 config.json、data 和 projects，绑定 127.0.0.1:19781，不会自动打开社交账号或启用开机自启。若没有自动打开，在本机浏览器访问 `http://127.0.0.1:19781/?key=你的web.key`，把最后一段换成 config.json 里 web.key 的值。不要公开这个地址。服务运行时保持终端打开，Ctrl+C 停止。移动仓库后同步更新 config.json 的 rootPath、pluginDir 和 chromeProfile。

想先看样例可运行 `npm run demo`，访问 [本机演示](http://localhost:19782/?key=demo)。独立的 demo 目录仅用于演示，写操作已禁用。正式工作台默认空白。

## 使用

### 1. 整理视频，交给 Agent 写稿

为每一期建一个唯一的英文目录，如 projects/ep01。放入成片.mp4，按需放入字幕.srt、封面/cover-16x9.jpg、封面/cover-4x3.png、封面/cover-3x4.png。使用 faststart 的 MP4。把下面这句话交给已登录且能访问工程目录的 Codex 或 Claude Code。

> 按 skills/maitian-publish/SKILL.md 阅读 projects/ep01 的字幕和成片，为七个平台分别写好发布素材.md。参照 examples/七平台发布素材.md 生成 publish.json，校验并汇报，停在草稿，不上传。

[Agent 流程](skills/maitian-publish/SKILL.md) · [七平台示例](examples/七平台发布素材.md)。模型由你所用的 Agent 提供。选择插件侧栏里可选的“AI 写文案”会连接原作者的 www.mdldm.club，需单独授权，向其发送文案素材，可能有配额或费用。使用本地 Agent 工作流不需要连接该服务。

### 2. 校验和登记

在仓库根目录另开终端。手动编辑文案后重新生成工程。目录名会成为期 ID。没有素材的期次请先准备成片，示例文案只演示格式。

```bash
node src/make-publish.mjs projects/ep01/发布素材.md projects/ep01
node src/validate.mjs projects/ep01
node src/hub.mjs plan projects/ep01
node src/hub.mjs status ep01
```

### 3. 登录与填表

`npm run login` 打开独立 Chrome 资料目录，也可在总览底部进入「系统设置」逐个登录。仅操作自己管理的账号。默认 direct 模式直接加载 publisher/lib，不用额外装扩展。需要 Chrome 侧栏时，在 chrome://extensions 打开开发者模式，加载已解压的 publisher 文件夹。它需要标签页、调试、存储等权限来操作指定创作者后台。选择工程根目录并检查本机路径。侧栏和中控二选一填写，避免重复上传。

以下指令会上传真实文件，执行前请核对工程与账号。删掉 --only douyin 才会按配置分批处理全部适用平台。

```bash
node src/hub.mjs run projects/ep01 --only douyin
```

在每个平台亲自核对封面、标签、原创声明、儿童受众、隐私和定时时间，再点发布。网站改版、页面语言、登录状态都可能影响自动填写。出现异常先检查平台草稿和已发布列表，不要连续重试。

### 4. 采集和复盘

```bash
node src/hub.mjs sync ep01
node src/hub.mjs metrics ep01
node src/hub.mjs followers
```

手工补录链接可用 `node src/hub.mjs mark ep01 douyin published --url 作品链接`。刷新总览查看结果。停止普通预览后可运行 `npm run monitor`，让电脑保持开机，按配置巡检、收集数据、处理已有分发计划和提醒。常驻服务会打开专用 Chrome，可能处理已排期的上传任务。飞书、转化来源等可在系统设置中配置。

播放、互动按每期各平台最新值汇总。趋势按有记录的平台计算，缺失日期沿用上次读数。新增粉丝是所选时段内最早和最新可用快照之差，不足两个时间点显示横线。

### 5. 记录收入

没有站点同步时，对已经登记并发布的期运行 `node src/attribution.mjs ep01 15 299.95`，记入累计 15 个注册和 299.95 元。重复执行覆盖这期的本地累计值。数字保存在本地 SQLite，刷新总览查看。

自有站点可以根据 [接口约定](src/site.mjs) 提供 campaignStats。每期使用不同的 utm_campaign，同一期各平台共享该标识，utm_source 单独区分渠道。站点要随注册和订单保存来源。无法明确分到单个平台的收入仅在全部平台下显示，同一活动只计一次。小鹅通销售汇总需单独配置，不能代替单期归因。

## 开发和隐私

- `npm test` 运行 Node 测试。测试与浏览器验收覆盖模拟数据、状态机和发布限制，未代替各平台登录实测。
- `node scripts/export-studio.mjs demo/site` 生成静态样例，托管时保持末尾斜杠。脚本不会读取本机配置或数据库。
- 不要把完整工作目录或调试端口暴露到公网。备份 config.json、data 和 projects 时按私密资料处理。只有正式服务使用本地口令，公开演示与私人数据库完全分离。
- 上游文档和辅助脚本可能涉及不同版本、其他平台或原作者的远端安装器。本版本请用本页命令启动。

## 致谢与许可

工作台及新增部分采用 [MIT](LICENSE)，内置发布助手按其公开仓库 [Apache-2.0](publisher/LICENSE) 文件分发。来源、版本和改动见 [NOTICE](NOTICE.md)。本项目为社区整合版，与上游官方发行独立。
