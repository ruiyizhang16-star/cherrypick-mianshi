# Cherry Pick 网站源码

两个网站共用一个 Cloudflare Worker（线上名 `liuzi-coach`），按域名区分：

| 网站 | 域名 | 前端文件 |
|---|---|---|
| 留子口语陪练（场景对话 + Presentation 陪练） | kouyu.cherrypick.cc | `coach-worker/src/app.html` |
| 樱答（英文面试陪练）：首页选方向；求职面 `/qiuzhi`；留学面 `/liuxue` | mianshi.cherrypick.cc | `coach-worker/src/iv.html` |

没有框架、没有 npm 依赖：前端是单文件 HTML + 原生 JS，后端是一个 Worker + D1 数据库。

## 目录

```
coach-worker/
  src/worker_src.js   后端入口：路由、兑换码/设备/席位、口语站接口、录音转写 /api/stt、后台 /admin
  src/iv_server.js    面试站后端：登录、出题、打分 /api/iv/score、改句、申请面试
  src/pres_server.js  Presentation 陪练后端：/api/pres/prep（讲稿→口语版）、/api/pres/score（分页评分）、/api/pres/qa（模拟问答）
  src/seo_server.js   GEO/SEO：每个入口页的标题、描述、JSON-LD、静态介绍和 FAQ，以及 /llms.txt、/robots.txt、/sitemap.xml
  src/app.html        口语站页面（它的 <style> 也被面试站复用）
  src/iv.html         面试站页面（作答页、结果页、我的）
  src/admin.html      口语站后台；src/iv_admin.html 面试站后台
  src/scenarios.json  口语内置场景
  src/build.py        把上面这些拼成一个文件 src/worker.js
  src/worker.js       打包产物 = 部署到线上的文件（不要手改）
  migrations/         D1 表结构（参考，Worker 启动时会自动建表）
  docs/上线步骤.md     部署和卖码说明
video-pipeline/       小红书短视频自动剪辑（Python + ffmpeg）
scripts/check.sh      本地检查
tests/iv-flow/        回归测试（假 AI + 无头浏览器）：面试作答流程、Presentation 陪练、设备规则、入口页截图，见其 README
```

## 改代码的流程

1. 改 `coach-worker/src/` 里的源文件（不要直接改 `worker.js`）。
2. 打包：`python3 coach-worker/src/build.py coach-worker/src`
3. 检查：`bash scripts/check.sh`（全部 OK 才算通过）
4. 本地跑：
   ```bash
   cd coach-worker
   cp wrangler.toml.example wrangler.toml
   cp .dev.vars.example .dev.vars      # 填 ADMIN_PASSWORD；GEMINI_API_KEY 可选
   npx wrangler@4 dev --local
   ```
   面试站本地访问要带请求头 `Host: mianshi.cherrypick.cc`（或用 `tests/iv-flow` 的做法）。
5. 部署：把新的 `src/worker.js` 发到 Cloudflare 的 `liuzi-coach`（步骤见 `docs/上线步骤.md`）。

## 面试站作答流程（2026-12 修过）

- `ivSubmit()`（iv.html）：录音 → `/api/iv/stt` 转写 → `scoreCall()` 打分 → `ivReport()` 出报告。
- 录音没声音、转写失败、回答少于 4 个词、评分失败或报告字段不全时，都调用 `ivRecover()`：留在这道题，回答保留在可编辑的输入框里，下面有「再提交一次」「🎙 重新录音」「⌨️ 改为打字」。
- `scoreCall()` 用 `reportGap()` 检查分数、`fix`、`rubric`、`notes` 等字段，缺了就当「评分暂未完成，可重试」。
- 只有 `ivReport()` 成功生成报告之后，才写入历史、加完成次数。
- 服务器端（iv_server.js `/api/iv/score`）同样先校验：回答少于 4 个词、或 AI 返回的改句/点评不全时返回错误，**不记历史、不扣次数**。

## 品牌名、入口和设备规则

- 面试站品牌名（暂定「樱答」）：改 `iv.html` 里的 `BRAND` 常量，以及 `seo_server.js` 里 `SEO` 的文案。
- 入口：`/` 让用户先选方向；`/qiuzhi` 求职面试、`/liuxue` 留学申请面试，各自的文案、题库预览和价格不同，后台和评分共用。登录后网址会自动换成码对应的那条线。
- 兑换码设备：`worker_src.js` 顶部 `MAX_DEVICES = 3`（最多绑 3 台）、`MAX_ONLINE = 2`（同一时间最多 2 台在用，10 分钟没操作自动让出）。后台「解绑」会同时清空。

## Presentation 陪练（口语站）

首页「Presentation 陪练」卡片进入。新建：贴讲稿或上传 PPTX（手机上直接解压读文字）/ PDF / 图片 → AI 生成分页口语版、难读词、6 个 Q&A 问题、开场和结尾。三种练法：分页练讲（计时、语速、填充词、没识别到的词、AI 两条建议）、模拟 Q&A、上台前 5 分钟速练（只练开场和结尾）。讲稿只存在用户浏览器的 localStorage，服务器不保存。评分失败、转写为空、太短时都停在原页、保留内容、可重录或打字。

## 密钥

真实的 `GEMINI_API_KEY`、`ADMIN_PASSWORD` 只放在 Cloudflare → Worker → Settings → Variables and Secrets，不要写进代码或提交到仓库。兑换码和学员数据在 Cloudflare D1 里，也不在仓库里。

更多背景见 `CLAUDE.md`（长期约定）和 `HANDOFF.md`（进度和待办）。
