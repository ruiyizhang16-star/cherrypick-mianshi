# HANDOFF（2026-12-15 迁移时整理）

标注：**[已验证]** = 线上用真 AI 或本地实测过；**[待验证]** = 写好/上线了但没在真设备或真场景测；**[无记录]** = 旧会话和项目记忆里找不到，需要 cc 补充。

## 版本说明
- 本目录源码 = `speaking-coach/正式版/源码/`（2026-12-15 05:21 UTC 由「做留学申请面试练习」线程同步，含申请面试 AP/APT）。重新 build 与 `src/worker.js` 逐字节一致。
- 该线程报告上线后「回读比对一致」，所以 src/worker.js 应等于线上版本；本次迁移**没有**登录 Cloudflare 再比对一次（容器连不上线上）。已知可能的差异：线上 ICONS 图标常量是 canvas 生成版。
- 原项目不是 Git 仓库，没有提交历史；新目录做了一次初始提交。

## 已上线
1. **樱说**（口语陪练） kouyu.cherrypick.cc（后台 /admin）
   - 12 个留学场景、「我先说它后改」、结束 3 道题、错题本 1/3/7/21 天复习、打卡、席位上限、一码 2 设备、PWA。[已验证：线上真 Gemini 跑通对话/纠错/出题/进度]
   - 录音模式：网页识别失败或 9 秒无反应→WebAudio 录 16k WAV→/api/stt（Gemini 转写，不扣次数）→键盘🎤兜底。[已验证：线上转写；待验证：真微信/华为/QQ]
2. **面试冲刺** mianshi.cherrypick.cc（后台 /admin，同密码）
   - 贴 JD 出 5 题+3 能力、4 方向题库、sponsorship 30 秒、STAR、语速/填充词、改 3 句再答、分享卡、中英双语、倒计时。[已验证：线上真 AI]
   - 录音模式 + 麦克风诊断行 +「测试麦克风」。[只在无头 Chrome 模拟 QQ/X5 测过]
3. **申请面试**（同 mianshi 站，`?site=ap` 直达）
   - 港/新/美/英/加；Kira 机面（一次机会）/真人面（AI 追问）；5 题模拟；自写题库 5 类；建项目读简历（粘贴/PDF/图片）出 3 看重点+7 题+提纲。[已验证：线上建项目、打分、追问、体验码限制；待验证：真手机麦克风走完整 Kira]
4. **本次迁移本地冒烟**：wrangler dev --local 下两站首页/后台/manifest/图标 200；后台生成 TRY-/APT- 码并登录成功；跨站码被拒。[已验证，未调 AI]

## 兑换码和小红书发货
- 后台生成→勾「首次使用才计时」→「导出卡密」→粘进小红书千帆商品卡密库自动发货；各码都有发货文案模板。
- [待验证] 千帆后台菜单名、发货消息里放网址是否受限，没实测。
- 正式码、客户数据都在 Cloudflare D1 `coach` 里，**不在本目录**。

## 官网订阅
- [无记录] 目前没有官网、没有在线支付或自动续费；收款全靠小红书卡密。若要做，需先定支付渠道（cc 在美国，学员多在国内）和是否接受固定成本。

## 2026-12-15 作答/评分流程修复（分支 fix/iv-scoring-flow，未部署）
- 录音没声音、转写失败、回答 <4 词、评分返回缺字段（如 score:0 无 fix）时：停在原题、保留回答、可重录或打字，显示「评分暂未完成，可重试」；只在报告生成成功后才记历史和完成次数。服务器端同样不记历史、不扣次数。[已验证：本地 wrangler + 假 AI，见 tests/iv-flow]
- 作答页按键、结果页布局重做（下一次重点卡片、改句卡片两列按键、底部固定「再答一遍」）。[待验证：真手机]

## 2026-12-15 第二批（同一分支，未部署）
- 口语站新增 Presentation 陪练（pres_server.js + app.html 末尾 Presentation 模块）。[已验证：本地假 AI 全流程；待验证：真 Gemini 生成质量、真手机录音、PPTX 实际文件]
- 面试站分两条线：/ 选方向、/qiuzhi 求职、/liuxue 留学；品牌暂定「樱答 by Cherry Pick」（iv.html BRAND 常量）。[已验证：本地截图]
- 兑换码：3 台设备、同时 2 台在用（cc 12-15 决定）。[已验证：本地 devices_test.sh]
- GEO：入口页服务器端写入标题/描述/canonical/JSON-LD/静态介绍+FAQ，新增 /llms.txt /robots.txt /sitemap.xml（seo_server.js）。[待做：上线后到百度/必应站长平台提交 sitemap]
- cc 12-15 决定：暂不做自动续费。

## 鸿蒙录音与评分问题
- 已做：华为/国内浏览器自动降级到录音模式或键盘🎤；无 TTS 时文字提示并教装英文 TTS 引擎；空回答不提交、不打 0 分。
- [待验证] 从没在真华为/鸿蒙机、真微信内置浏览器上测过。
- [无记录] 鸿蒙上具体的「评分问题」现象没有记录在案，需 cc 提供截图（页面里的诊断行：浏览器·mic·MR·AC·路径·错误·KB·音量）。
- 已知小瑕疵：AI 只给第 1 句改句提示时其余显示通用提示；切语言后已有报告不重译。

## GEO（让 AI 搜索推荐 Cherry Pick）
- [无记录] 还没做任何 GEO 工作（没有 llms.txt、结构化数据、官网内容页）。两站目前只有单页 App。

## 未完成 / 下一步（建议顺序）
1. cc 用真手机（华为/鸿蒙、微信、iPhone）各走一遍：口语录音、面试录音、Kira 流程；收集诊断行截图。
2. 大陆网络能否打开 kouyu/mianshi（待 cc 手机验证）。
3. 鸿蒙评分问题：拿到现象后再定修法。
4. 求职面试二阶段（XYZ 简历体检、拒信复盘、H-1B LCA）未做。
5. 官网订阅、GEO：先和 cc 确认要不要做、预算多少。
6. 视频：雅思口语现场第 2 场未做；ep07-10 未按 v2 剪辑重做。蝉镜余约 841 豆（12-14 记录）。

## 本地运行缺的配置（变量名和用途）
| 变量 | 用途 | 必需 |
|---|---|---|
| ADMIN_PASSWORD | /admin 后台登录（两站共用） | 本地测后台需要，随便填 |
| GEMINI_API_KEY | 所有 AI：对话、打分、出题、转写 | 测 AI 功能需要（真实 key 只在 Cloudflare Secrets） |
| OPENAI_API_KEY | 备用 AI | 可选 |
| AI_MODEL | 覆盖默认模型 | 可选 |
| D1 绑定 DB / database_id | 数据库 | 本地 `--local` 任意填；线上 ID 在 Cloudflare D1 页面 |
| HEYGEN_API_KEY | video-pipeline/heygen.py（未实测） | 可选 |
| Cloudflare 登录 | 部署（以往在 cc 浏览器里用 dash 会话） | 部署时需要 |

## 不在本目录、也不该带过来的东西
真实密钥、正式兑换码、D1 学员数据、成片视频/录音（在原项目 `videos/`）、截图（`speaking-coach/正式版/截图/`）、旧备份（`speaking-coach/备份-面试冲刺包之前/`）。

## 常用链接
- 策划 https://claude.ai/artifact/WeTmM2gL3WRHunfCB3G2J2 · 求职系列 https://claude.ai/artifact/UKhc5NWfLjpSgEyJYuLhL4
- 面试站 v2 方案 https://claude.ai/artifact/8Rn3rNYS2zreLCcxxUu6dZ · 申请面试评估 https://claude.ai/artifact/EzAABGdTpNKq23tqwPPUzW
- 新系列剧本 https://claude.ai/artifact/8EtrveUhZwbozYoNm6CHEH

## 2026-12-15 上线记录
- cc 同意「直接更新线上」后，把 fix/iv-scoring-flow 的 c9670de 版 worker.js 部署到 Worker liuzi-coach（新版本 f7f0817f，14:52 UTC+8）。只替换了脚本内容（PUT content），D1 绑定和两个密钥保持不变；ICONS 行沿用线上 canvas 版。
- 部署前比对：线上旧版与 main 只差 ICONS 行和 BUILTIN 的 JSON 排版（内容相同），没有仓库外的改动。
- 回滚：Cloudflare 后台 liuzi-coach → Deployments 选上一版 fd803bdd 即可。
- 线上检查通过：mianshi / qiuzhi / liuxue / llms.txt / sitemap / robots、kouyu 首页与 Presentation 入口。

## 樱答（分支 feat/yingpin，2026-12-15，未部署）
面试站改成「樱答 by Cherry Pick」：一个账号，留学面 + 求职面两条线。mianshi.* 和 yingpin.* 都走这里。
- 新文件：`yp_bank.js`（细分题库：留学面 19 个方向 126 题、求职面 9 类 58 题，每类有面经规律和常见坑，自写）、`yp_server.js`（账号、兑换、邀请、设备、官网页面、llms.txt/sitemap/Schema）、`yp_app.html`（练习 App，/app）、`yp.css`（官网和 App 共用样式）。
- 页面：`/` 首页、`/liuxue` `/qiuzhi`、`/bank/<方向>`、`/pricing`、`/faq`、`/app`（练习）、`/classic`（旧版兑换码页面，老学员还能用）。
- 账号：邮箱+密码（PBKDF2），兑换码在「我的」里充值天数到账号；兑换后旧码不能再在旧页面登录，练习记录迁到账号。最多 3 台设备、同一时间 2 台在练、每 7 天自助移除 2 次。邀请：被邀请人首次兑换付费码，双方各 +7 天（每月上限 10 次）。没有邮箱验证：忘记密码 → 小红书私信 → 后台「樱答账号」重置临时密码。
- 价格只改 `yp_server.js` 里的 `YP_PLANS`（冲刺卡 29.9/14 天、月卡 49、季卡 99、全家桶 149，cc 未最终确认）。码前缀：AP-/IV- 冲刺，APM-/IVM- 月卡，APQ-/IVQ- 季卡，YP- 全家桶。
- 评分：题库题会把该专业「考官想听到的」和「常见坑」放进提示词，返回 VERDICT（一句话判断）和 REWRITE（用学员经历改写，[方括号] 是待补信息）。
- 测试：`tests/yp/start.sh ../../coach-worker` 后 `node flow.js /tmp/shots`（注册、题库作答、评分不完整/AI 500 可重试、正常出报告、截图）。旧的 `tests/iv-flow` 现在测 `/classic`。
- 找回密码（12-15 晚）：登录页「忘记密码」→ 邮箱 6 位验证码（15 分钟有效，60 秒限发 1 次、每天 5 次，输错 5 次作废）→ 重设并登录。发信优先用 Cloudflare Email Service 绑定 `EMAIL`（要 Workers 付费版），否则用 Resend（密钥 `RESEND_API_KEY`，免费每天 100 封），发件人 `MAIL_FROM`。都没配时页面提示私信。
- 项目库 `yp_progs.js`：41 个港新英热门硕士项目的官网介绍摘要（改写，不是原文）和来源链接。「添加申请项目」里可搜索选择，自动带入学校、项目名、地区、方向和介绍；题库页 /bank/<方向> 也列出该方向的项目。每年核对一次。测试：`node tests/yp/forgot_prog.js /tmp/shots`。


## Google 登录（12-16，feat/yingpin-v2）
- 樱答注册/登录页有「用 Google 继续」，只有 Cloudflare 里设了变量 GOOGLE_CLIENT_ID 和 Secret GOOGLE_CLIENT_SECRET 才显示。
- 流程：/auth/google → Google → /auth/google/cb（核对 state cookie、换 token、核对 aud/iss/email_verified）→ 找 g_sub 或同邮箱账号（同邮箱自动关联）或新建（无密码，带邀请码）→ yp_tick 一次性票据 5 分钟 → /app#/g/<票据> → /api/yp/gfinish 带设备换登录态（设备满了照常选设备移除）。
- 只用 Google 注册的账号：密码登录会提示用 Google；「我的」里可以直接设密码；忘记密码也能设。
- 微信/小红书等内置浏览器不显示 Google 按钮（Google 不允许），提示先「在浏览器打开」。
- Google Cloud 里重定向 URI：https://mianshi.cherrypick.cc/auth/google/cb（以后换域名要再加一条）。
- 测试：tests/yp/g_test.js（18 项）、tests/yp/g_shots.js（浏览器走一遍 + 截图）。
- 口语站品牌名改为「樱说」，面试站「樱答」。

## 爱发电方案（12-16 调整）
- 爱发电「订阅方案」按月卖，买家可一次买几个月：每个月加 30 天（看订单 month）。「售卖方案」按 YP_PLANS 天数 × 件数。
- AFDIAN_PLANS 写法：{"month":{"id":"方案ID","price":"49"},"all":{"id":"方案ID","price":"69"}}；只列出配了的套餐。
- 没带标记的订单（自动续费）按同一爱发电买家上次加到的账号和线自动加天数（yp_afd.buyer）。
- 12-16 cc 改成爱发电 3 个方案：樱答 · 求职版（键 job，只加求职面）、樱答 · 留学版（键 ap）、双轨会员（键 all，两项）。AFD_DEF 在 yp_server.js。AFDIAN_PLANS = {"job":{"id":"…","price":"49"},"ap":{"id":"…","price":"49"},"all":{"id":"…","price":"69"}}。
- 爱发电方案 ID（12-16 cc 给的，不是密钥）：上线时变量 AFDIAN_PLANS 填
  {"ap":{"id":"6aad876af8be11f18e74525400c8052f","price":"49"},"job":{"id":"68604934f8be11f1bd5f52540083324c","price":"49"},"all":{"id":"6d237126f8be11f1b97152540083324c","price":"<双轨会员价格>"}}
  付款链接用 ifdian.net（爱发电新域名），回查接口仍用 afdian.com/api/open。
  AFDIAN_USER_ID（可作普通变量）= 072682a8f8b611f1aa30525400c8052f；AFDIAN_TOKEN 由 cc 自己填成 Secret。

## 求职面扩充（12-16，分支 feat/job-bank，基于 feat/yingpin-v2 334352f，未部署）
- 新文件 `coach-worker/src/yp_jobs.js`（build 时拼在 yp_bank.js 后面）：求职面从 9 个方向 58 题扩到 35 个方向 214 题。
- 新岗位：国内秋招通用（群面 / HR 面）、银行与风控、企业财务 FP&A、数据科学与机器学习、硬件与电子、机械制造与供应链、运营、快消与管培生、销售与 BD、人力资源、UX 设计、医药生物与器械；「市场营销与运营」改名「市场营销与品牌」。
- 企业专题（`co: true`，分类「国内大厂专题」「外企与名企专题」）：字节、腾讯、阿里、美团、华为、Google、Amazon、Microsoft、Meta、麦肯锡、高盛、摩根大通、四大、宝洁。`steps` 只写官方页面 / 官方 FAQ / 官方发布报道能查到的流程，`src` 列来源（官方 / 媒体 / 面经），面经条目在 laws 里标「面经」和年份。`YP_CO_CHK` 是核对年月，建议每季度核对。
- 页面：/bank/co-xxx 显示「面试流程」「考察重点」「来源」；App 题单里企业专题多一个流程和来源折叠块；贴 JD 的岗位方向下拉不含企业专题。
- 修了 /bank/<id> 路由不认数字的问题（以前 /bank/job-big4 打不开）。
- 测试：`tests/yp/jobs_co.js`（公开页、App 题单、新岗位题完整评分出报告）。

## 搜索引擎验证 meta（12-17）
- 百度验证写死在 seo_server.js 的 BAIDU_V（不要删，作为兜底）。
- 其他搜索引擎（搜狗、360、神马等）用 Cloudflare 普通变量 SITE_VERIFY_META（JSON，按域名），只在两站首页 <head> 输出，name/content 已转义：
  `{"mianshi.cherrypick.cc":[{"name":"sogou_site_verification","content":"..."}],"kouyu.cherrypick.cc":[{"name":"...","content":"..."}]}`
- 变量缺失或 JSON 写错时只输出百度验证；列表里没写百度时自动补上。改变量在 Cloudflare 后台 Settings → Variables 里加普通文本变量，不影响其他绑定和密钥。
- 文件验证：普通变量 SITE_VERIFY_FILES（JSON），`{"kouyu.cherrypick.cc":{"/shenma-site-verification.txt":"文件内容"}}`，按域名和路径完全匹配，返回 text/plain、200、no-store；GET/HEAD 都行，优先级高于所有其他路由。
- 验证 meta 现在紧跟 viewport、在 <title> 之前输出（之前樱说首页的 meta 在 JSON-LD 之后，位置靠后）。

## 百度收录复核（2026-12-26，Claude 在 cc 的浏览器里查的）
结论：两站在百度**验证正常、页面能抓，但百度一次都没来抓，索引量为 0**。问题不在网站代码，而在百度对「没有 ICP 备案的新站」基本不给配额、不主动抓。

### 证据
| 项目 | 樱答 mianshi | 樱说 kouyu |
|---|---|---|
| 百度站点验证 | 通过（站点列表「没有新消息或近期的严重问题」） | 通过（同左） |
| 首页百度验证 meta | 线上仍在（codeva-XnlgJ0cDUx） | 线上仍在（codeva-pWlOvAxOEv） |
| 线上 sitemap.xml | 200，121 个 loc | 200，6 个 loc |
| 线上 robots.txt | Allow /；Disallow /app /admin /classic /auth/；有 Sitemap 行 | Allow /；Disallow /admin /api/；有 Sitemap 行 |
| 百度索引量（12-16～12-24） | 每天 0 | 每天 0 |
| 百度抓取频次（11-27～12-24） | 0 | 未单独截图，索引同为 0 |
| 普通收录 · 数据反馈 | 只有 12-16 手动提交 10 条，之后没有；API 提交 0；sitemap 0 | 据 12-16 记录手动提交 5 条（本次没截图） |
| sitemap 提交配额 | 0（新站、无备案，平台不开放） | 0 |

其他平台（12-26 同日）：Google 已收录 9 页、49 次展示、平均排名 5.4；Bing 20 次展示、1 次点击，12-26 用 URL Submission 推了 100 个网址（还剩 /bank/job-pevc 之后 27 个）；搜狗、神马已验证并提交；360 因无备案无法验证。

### 建议（给 Codex / 网站线程）
1. **百度先别投入太多工程**：无 ICP 备案时，百度几乎不抓，提交再多也大概率是 0。真要做百度，先解决备案（需要国内主体和国内服务器/CDN 接入，cc 还没决定主体）。
2. **可以零成本做的**：
   - 百度「普通收录 → API 提交」：手动提交和 API 共用每日配额，可写个小脚本每天推几条新页面（尤其 /bank/*，从没推过）。接口地址里有 token，**只能放 Cloudflare Secret 或 cc 本地，不要进仓库**。
   - 接 **IndexNow**（Bing、Yandex、Seznam 等共用；百度、Google 不支持）：在站点根目录放 `/<key>.txt`，内容等于 key，再在发版后 POST 网址列表到 api.indexnow.org。key 不算密钥，但建议放普通变量。仓库里目前没有 IndexNow 相关代码。
   - Bing 提示「title / meta description 太短」：现在首页 title 47 字、描述 116 字（mianshi），kouyu 58 / 131 字。中文按字数其实不短，Bing 可能按字节或针对的是 /bank/* 子页面，建议先检查子页面的 title/desc 是否过短或重复。
3. **外链**：Google、Bing 都提示外链少。/mnt/project-files/geo-articles-2026-12-17/ 有 8 篇知乎/小红书初稿，发出去带网址（知乎可带，小红书正文不放网址）。
4. **不要动**：首页的百度/搜狗/神马验证 meta、Cloudflare 变量 SITE_VERIFY_META 和 SITE_VERIFY_FILES、DNS 里的 google-site-verification TXT。删了会掉验证。
5. 下一次复核建议在 1～2 周后看百度索引量和抓取频次；如果仍是 0，就确认是备案问题，不再花时间。

## IndexNow（12-27）
- 密钥 INDEXNOW_KEY 写在 seo_server.js（公开的，不是密码），两站都提供 /<key>.txt。
- build.py 每次构建写入 BUILD_ID（worker.js 内容哈希）。上线后每个域名第一次被访问时，Worker 在后台把 sitemap 里的全部地址 POST 到 api.indexnow.org，每个版本只提交一次；记录在 D1 settings 表（indexnow:<host> 和 indexnow:<host>:last，含状态码）。
- 测试里 mock 把 api.indexnow.org 换成本地 9999，请求体写到 /tmp/last_indexnow.json。
