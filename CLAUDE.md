# CLAUDE.md（Cherry Pick 长期约定）

和 cc 沟通一律用中文。cc 是在美国读书的留学生，小红书账号「Cherry」，品牌 Cherry Pick，用 Edge 浏览器。

## 项目结构
```
coach-worker/            一个 Cloudflare Worker（线上名 liuzi-coach）同时服务两个站，按 hostname 区分
  src/worker_src.js      口语站后端 + 路由 + 兑换码/席位/后台逻辑；含 // __IV_SERVER__ 占位
  src/iv_server.js       面试站后端（handleIV：求职面试 IV/IVS/IVT + 申请面试 AP/APT）
  src/pres_server.js     口语站 Presentation 陪练后端（handlePres）
  src/seo_server.js      GEO/SEO：入口页静态内容、JSON-LD、llms.txt、robots、sitemap
  src/app.html           口语站前端 kouyu.cherrypick.cc（CSS 也被面试站复用）
  src/iv.html            面试站前端 mianshi.cherrypick.cc（/*__BASE_CSS__*/ 由 build 从 app.html 拷入）
  src/admin.html         口语站后台 /admin
  src/iv_admin.html      面试站后台 /admin
  src/scenarios.json     口语内置场景
  src/build.py           把以上文件拼成单文件 src/worker.js
  src/worker.js          打包产物 = 当前线上版本（不要手改，改源码后重新 build）
  migrations/0001_schema.sql  D1 表结构（参考；Worker 启动时自动建表）
  docs/上线步骤.md        给 cc 看的部署/卖码说明
video-pipeline/          小红书短视频自动剪辑（Python + ffmpeg），见其 README
scripts/check.sh         本地检查
```
没有 npm 依赖，没有框架。前端是单文件 HTML + 原生 JS。

## 常用命令
- 打包：`python3 coach-worker/src/build.py coach-worker/src`（会覆盖 src/worker.js）
- 检查：`bash scripts/check.sh`（重新 build 比对、JS/HTML 内联脚本语法、json、Python 语法）
- 本地跑：`cd coach-worker && cp wrangler.toml.example wrangler.toml && cp .dev.vars.example .dev.vars`（填 ADMIN_PASSWORD，可选 GEMINI_API_KEY）→ `npx wrangler@4 dev --local`。面试站本地测试加请求头 `Host: mianshi.cherrypick.cc`。不填 GEMINI_API_KEY 时登录/后台/页面能跑，AI 接口会报错。
- 视频：`cd video-pipeline && ./setup.sh`（装 ffmpeg/字体/numpy scipy pillow，并生成 assets/sfx 音效）。

## 线上与部署（重要）
- 一个 Worker `liuzi-coach` + 一个 D1 库 `coach`（绑定名必须是 DB）。自定义域：kouyu.cherrypick.cc、mianshi.cherrypick.cc；备用 liuzi-coach.liuzi-kouyu.workers.dev。
- 密钥只在 Cloudflare → Worker → Settings → Variables and Secrets：GEMINI_API_KEY、ADMIN_PASSWORD（两站后台共用）。不要写进代码、文档、聊天或压缩包。
- 以往部署方式：在 cc 自己的浏览器里登录 dash.cloudflare.com，用 /api/v4 的 workers/scripts/liuzi-coach/content 接口 GET content/v2 → 替换 → PUT（metadata 带 D1 绑定 + keep_bindings 保留密钥），再 GET 回读比对。大文件分段 gzip+base64 经 localStorage 拼接，用完删除。容器访问不到 workers.dev/自定义域，线上验证要用浏览器。
- 线上的 PWA 图标（ICONS 常量）是浏览器 canvas 生成版，可能和本地 src 不同；整文件覆盖部署前先取线上那一行。
- **部署、推送、改线上数据都要 cc 明确同意。**

## 产品规则
- 兑换码前缀：口语 LX-（会员，31 天，占席位）/ TRY-（试用 3 天 60 轮，不占席）；面试 IV-（29.9/14 天/400 次/3 岗位）、IVS-（春招季卡 69/90 天/限席，默认 50）、IVT-（体验）；申请面试 AP-（29.9/14 天/3 项目）、APT-（体验 3 天/1 项目）。跨站码互相拒绝。一码最多 3 台设备、同时 2 台在线。可勾「首次使用才计时」。
- 销售：小红书店铺虚拟商品 + 卡密自动发货（后台「导出卡密」）。
- AI：Gemini 免费 key。面试接口用 gemini-3.5-flash-lite + 逐行文本格式（flash-lite-latest 的 JSON 模式中文常出错字），失败回退 gemini-flash-lite-latest。不要把静音录音送转写（Gemini 会编句子）。
- 定位：「只陪练，不陪考」，不代写、不保结果、sponsorship 只练表达不是移民建议。题库自写，不搬小红书原文。

## cc 的硬性要求
- 零固定成本：没有明确客户前不开付费 API、不充值。花钱（含蝉镜蝉豆）前先报用量。
- 任何对外网址/页面不得出现 cc 的邮箱、真名，用「Cherry / Cherry Pick」代称。
- 学员在国内居多（华为/鸿蒙、微信、QQ 浏览器）：语音必须有录音模式和键盘🎤兜底。
- 测试码 note 用 `claude-test`，测完从 codes/usage/sessions/mistakes/iv_runs/iv_jobs 删干净；别占 cc 自己的码。
- 视频：美国校园设定（托福不是雅思）；不同角色用不同脸和声音；结尾引导「点视频下方链接」；Cherry 说必须有可查证来源。
