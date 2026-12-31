// ===== 樱答（mianshi.cherrypick.cc）：账号 + 公开页面 =====
// 一个账号两条线：留学面（ap）和求职面（job）。兑换码充值到账号，最多 3 台设备，邀请好友双方各 +14 天。
// 练习接口沿用 handleIV：账号在练习数据里的身份是 "U<id>"（兑换码都带短横线，不会撞）。
const YP_MAX_DEV = 3, YP_ON_DEV = 2, YP_ON_MS = 10 * 60 * 1000, YP_RM_PER_WEEK = 2, YP_INV_DAYS = 14, YP_INV_MONTH = 10;
const YP_FREE_CAP = 40, YP_PAID_CAP = 600; // 每月 AI 次数：免费 / 会员
// 码的类型 → 给哪条线加多少天（days 为空 = 用码自己的 days）
const YP_GRANT = { interview: ["job"], ivseason: ["job"], apply: ["ap"], ypap30: ["ap"], ypjob30: ["job"], ypap90: ["ap"], ypjob90: ["job"], ypall90: ["ap", "job"], ypall30: ["ap", "job"] };
const YP_KIND_DAYS = { interview: 14, ivseason: 90, apply: 14, ypap30: 30, ypjob30: 30, ypap90: 90, ypjob90: 90, ypall90: 90, ypall30: 30 };
// 价格：只在这里改，页面、爱发电和后台都读这里（cc 12-16 定：只卖 3 个月度方案，和爱发电一致）。
// 旧的冲刺卡 / 季卡 / 全家桶兑换码（IV- AP- APQ- IVQ- YP-）照样能兑换，只是不再上架。
const YP_PLANS = [
  { id: "job", name: "樱答 · 求职版", price: "49", days: 30, lines: 1, fix: "job", note: "求职面每月加 30 天", kinds: { job: "ypjob30" }, prefix: "IVM-" },
  { id: "ap", name: "樱答 · 留学版", price: "49", days: 30, lines: 1, fix: "ap", note: "留学面每月加 30 天", kinds: { ap: "ypap30" }, prefix: "APM-" },
  { id: "all", name: "双轨会员", price: "69", days: 30, lines: 2, fix: "all", note: "留学面 + 求职面各加 30 天", kinds: { all: "ypall30" }, prefix: "YP2-", hot: true },
];
const YP_BUY = "小红书搜「Cherry Pick 樱答」，在主页「服务」里购买，付款后会私信发你兑换码；登录后在「我的」里兑换。";

let YP_READY = false; // 每个 Worker 实例只建一次表
async function ypInit(env) {
  if (YP_READY) return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS yp_users (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE, pw TEXT, created INTEGER, inv TEXT UNIQUE, ref INTEGER, ap_exp INTEGER DEFAULT 0, iv_exp INTEGER DEFAULT 0, paid INTEGER DEFAULT 0, devices TEXT DEFAULT '[]', rmlog TEXT DEFAULT '[]', invlog TEXT DEFAULT '[]', fails INTEGER DEFAULT 0, lock INTEGER DEFAULT 0, note TEXT)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS yp_sess (tok TEXT PRIMARY KEY, uid INTEGER, dev TEXT, at INTEGER)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS yp_sess_uid ON yp_sess (uid)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS yp_afd (otn TEXT PRIMARY KEY, uid INTEGER, plan TEXT, lines TEXT, amount TEXT, at INTEGER)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS yp_tick (t TEXT PRIMARY KEY, uid INTEGER, exp INTEGER)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS yp_alipay (otn TEXT PRIMARY KEY, uid INTEGER NOT NULL, plan TEXT NOT NULL, amount INTEGER NOT NULL, days INTEGER NOT NULL, ap INTEGER NOT NULL, job INTEGER NOT NULL, app_id TEXT NOT NULL, seller_id TEXT NOT NULL, created INTEGER NOT NULL, checked_at INTEGER DEFAULT 0, status TEXT NOT NULL DEFAULT 'pending', trade_no TEXT UNIQUE, paid_at INTEGER)"),
    env.DB.prepare("CREATE UNIQUE INDEX IF NOT EXISTS yp_alipay_pending ON yp_alipay(uid, plan) WHERE status='pending'"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS yp_nowpay (uid INTEGER NOT NULL, product_id TEXT NOT NULL, plan TEXT NOT NULL, app_id TEXT NOT NULL, decision TEXT NOT NULL DEFAULT 'PENDING', valid_from INTEGER NOT NULL DEFAULT 0, valid_until INTEGER NOT NULL DEFAULT 0, checked_at INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(uid,product_id))"),
  ]);
  try { await env.DB.prepare("ALTER TABLE codes ADD COLUMN used_by TEXT").run(); } catch (e) {}
  for (const c of ["rc TEXT", "rc_exp INTEGER DEFAULT 0", "rc_tries INTEGER DEFAULT 0", "rc_log TEXT DEFAULT '[]'", "g_sub TEXT", "ap_np_anchor INTEGER DEFAULT 0", "iv_np_anchor INTEGER DEFAULT 0"]) { try { await env.DB.prepare("ALTER TABLE yp_users ADD COLUMN " + c).run(); } catch (e) {} }
  try { await env.DB.prepare("ALTER TABLE yp_afd ADD COLUMN buyer TEXT").run(); } catch (e) {}
  YP_READY = true;
}
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const rnd = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
async function pwHash(pw, salt) {
  salt = salt || rnd(16);
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: new TextEncoder().encode(salt), iterations: 100000, hash: "SHA-256" }, k, 256);
  return salt + ":" + hex(bits);
}
const INV_ALPH = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const invCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map((x) => INV_ALPH[x % INV_ALPH.length]).join("");
const normEmail = (e) => s(e, 120).trim().toLowerCase();
const okEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const devName = (ua) => { ua = String(ua || ""); const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /HarmonyOS|OpenHarmony/.test(ua) ? "鸿蒙" : /Android/.test(ua) ? "安卓手机" : /Mac OS X/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows 电脑" : "设备";
  const br = /MicroMessenger/.test(ua) ? "微信" : /QQBrowser|MQQBrowser/.test(ua) ? "QQ 浏览器" : /HuaweiBrowser/.test(ua) ? "华为浏览器" : /Edg\//.test(ua) ? "Edge" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : /Firefox/.test(ua) ? "Firefox" : "浏览器";
  return os + " · " + br; };
const daysLeft = (exp, now) => (exp > now ? Math.ceil((exp - now) / DAY) : 0);

function userOut(u, now) {
  return { email: u.email, inv: u.inv, ap: { exp: u.ap_exp > now ? day(u.ap_exp) : "", days: daysLeft(u.ap_exp, now) }, job: { exp: u.iv_exp > now ? day(u.iv_exp) : "", days: daysLeft(u.iv_exp, now) },
    devices: JSON.parse(u.devices || "[]").map((d) => ({ id: d.id.slice(0, 10), name: d.name, at: day(d.at) })), invCount: JSON.parse(u.invlog || "[]").length, paid: !!u.paid, hasPw: !!u.pw };
}
async function ypUser(env, tok) {
  if (!/^[0-9a-f]{64}$/.test(tok || "")) return null;
  const r = await env.DB.prepare("SELECT u.* FROM yp_sess t JOIN yp_users u ON u.id=t.uid WHERE t.tok=?").bind(tok).first();
  return r || null;
}
// 设备：已登记直接通过；没满就登记；满了返回设备列表让学员自己移除
async function ypDevice(env, u, dev, ua, now) {
  const list = JSON.parse(u.devices || "[]"), hit = list.find((d) => d.id === dev);
  if (hit) { hit.at = now; await env.DB.prepare("UPDATE yp_users SET devices=? WHERE id=?").bind(JSON.stringify(list), u.id).run(); return true; }
  if (list.length >= YP_MAX_DEV) return false;
  list.push({ id: dev, name: devName(ua), at: now });
  await env.DB.prepare("UPDATE yp_users SET devices=? WHERE id=?").bind(JSON.stringify(list), u.id).run();
  u.devices = JSON.stringify(list);
  return true;
}
async function newSess(env, u, dev, now) {
  const tok = rnd(32);
  await env.DB.prepare("INSERT INTO yp_sess (tok, uid, dev, at) VALUES (?,?,?,?)").bind(tok, u.id, dev, now).run();
  return tok;
}
const devFull = (u, now) => ({ error: `这个账号已经登录了 ${YP_MAX_DEV} 台设备。移除一台不用的设备后，就能在这台登录（每 7 天最多移除 ${YP_RM_PER_WEEK} 次）。`, need: "device",
  devices: JSON.parse(u.devices || "[]").map((d) => ({ id: d.id.slice(0, 10), name: d.name, at: day(d.at) })), rmLeft: rmLeft(u, now) });
const rmLeft = (u, now) => YP_RM_PER_WEEK - JSON.parse(u.rmlog || "[]").filter((t) => now - t < 7 * DAY).length;
async function rmDevice(env, u, short, now) {
  if (rmLeft(u, now) <= 0) throw new Error(`这 7 天已经移除过 ${YP_RM_PER_WEEK} 次设备了。确实需要换设备，请在小红书 / 抖音私信 Cherry Pick。`);
  const list = JSON.parse(u.devices || "[]"), d = list.find((x) => x.id.slice(0, 10) === short);
  if (!d) throw new Error("没有找到这台设备，刷新后再试");
  const log = JSON.parse(u.rmlog || "[]").filter((t) => now - t < 7 * DAY); log.push(now);
  const left = list.filter((x) => x !== d);
  await env.DB.batch([env.DB.prepare("UPDATE yp_users SET devices=?, rmlog=? WHERE id=?").bind(JSON.stringify(left), JSON.stringify(log), u.id), env.DB.prepare("DELETE FROM yp_sess WHERE uid=? AND dev=?").bind(u.id, d.id)]);
  u.devices = JSON.stringify(left); u.rmlog = JSON.stringify(log);
}
// 加天数：从「现在」和「当前到期日」里较晚的那个往后加
async function addDays(env, uid, lines, days, now) {
  await ypGrantDaysStatement(env, uid, lines, days, now).run();
}

function ypGrantDaysStatement(env, uid, lines, days, now, otn = null) {
  const gate = otn ? " AND EXISTS (SELECT 1 FROM yp_alipay WHERE otn=? AND status='applying')" : "";
  return env.DB.prepare("UPDATE yp_users SET " + ypGrantExpr("yp_users") + " WHERE id=?" + gate)
    .bind(...ypGrantArgs(lines, now, days * DAY), uid, ...(otn ? [otn] : []));
}

function ypGrantExpr(alias) {
  const ap = nowpayExpirySQL(alias,"ap"), job = nowpayExpirySQL(alias,"job");
  return `ap_exp=CASE WHEN ? THEN MAX(COALESCE(ap_exp,0),?,${ap})+? ELSE ap_exp END, iv_exp=CASE WHEN ? THEN MAX(COALESCE(iv_exp,0),?,${job})+? ELSE iv_exp END, ap_np_anchor=CASE WHEN ? AND ${ap}>MAX(COALESCE(ap_exp,0),?) THEN ${ap} ELSE ap_np_anchor END, iv_np_anchor=CASE WHEN ? AND ${job}>MAX(COALESCE(iv_exp,0),?) THEN ${job} ELSE iv_np_anchor END`;
}

function ypGrantArgs(lines, now, duration) {
  const ap = +lines.includes("ap"), job = +lines.includes("job");
  return [ap, now, duration, job, now, duration, ap, now, job, now];
}

// 第一次付费：同一事务内判断邀请奖励、给双方加天数、标记首付。
function ypFirstPaidStatements(env, uid, lines, now, otn = null) {
  const gate = otn ? " AND EXISTS (SELECT 1 FROM yp_alipay WHERE otn=? AND status='applying')" : "";
  const guard = otn ? [otn] : [];
  const m = month(), grantArgs = ypGrantArgs(lines, now, YP_INV_DAYS * DAY);
  const eligible = "(SELECT COUNT(*) FROM json_each(COALESCE(NULLIF(inviter.invlog,''),'[]')) WHERE json_extract(value,'$.m')=?)<?";
  return [
    env.DB.prepare("UPDATE yp_users AS buyer SET " + ypGrantExpr("buyer") + " WHERE buyer.id=? AND COALESCE(buyer.paid,0)=0 AND EXISTS (SELECT 1 FROM yp_users AS inviter WHERE inviter.id=buyer.ref AND inviter.id<>buyer.id AND " + eligible + ")" + gate)
      .bind(...grantArgs, uid, m, YP_INV_MONTH, ...guard),
    env.DB.prepare("UPDATE yp_users AS inviter SET " + ypGrantExpr("inviter") + ", invlog=json_insert(COALESCE(NULLIF(invlog,''),'[]'),'$[#]',json_object('m',?,'at',?,'uid',?)) WHERE inviter.id=(SELECT ref FROM yp_users WHERE id=? AND COALESCE(paid,0)=0) AND inviter.id<>? AND " + eligible + gate)
      .bind(...grantArgs, m, now, uid, uid, uid, m, YP_INV_MONTH, ...guard),
    env.DB.prepare("UPDATE yp_users SET paid=1 WHERE id=? AND COALESCE(paid,0)=0" + gate).bind(uid, ...guard),
  ];
}

async function ypFirstPaid(env, u, lines, now) {
  const [buyerBonus] = await env.DB.batch(ypFirstPaidStatements(env, u.id, lines, now));
  return buyerBonus.meta.changes ? YP_INV_DAYS : 0;
}

// ===== 爱发电：网页直接付款，付款后自动给账号加天数 =====
// 需要：Secrets AFDIAN_USER_ID、AFDIAN_TOKEN（爱发电「开发者」页面）；变量 AFDIAN_PLANS = {"month":{"id":"方案ID","price":"49"},"all":{"id":"…","price":"69"}}
// （也兼容旧写法 {"month":"方案ID"}，价格就用 YP_PLANS 里的。）只配了的套餐才会出现在「我的 → 开通会员」。
// 爱发电「订阅方案」按月卖，买家可以一次买几个月：每个月加 30 天（订单里的 month）。「售卖方案」按套餐自己的天数 × 件数。
// 爱发电的 Webhook 没有签名，所以收到通知后一律用订单号回查爱发电 API，金额和状态对了才加天数；同一订单只加一次。
// 爱发电上的 3 个订阅方案就是 YP_PLANS 那 3 个（键 job / ap / all），每个只加对应的那条线，不用学员再选。
const afdDef = (k) => YP_PLANS.find((p) => p.id === k) || null;
const afdCfg = (env) => { let c = {}; try { c = JSON.parse(env.AFDIAN_PLANS || "{}") || {}; } catch (e) {} const o = {};
  for (const [k, v] of Object.entries(c)) { const id = typeof v === "string" ? v : v && v.id; if (id && afdDef(k)) o[k] = { id: String(id), price: v && v.price ? String(v.price) : "" }; } return o; };
const afdPlans = (env) => Object.fromEntries(Object.entries(afdCfg(env)).map(([k, v]) => [k, v.id]));
// 页面上能直接付款的套餐（只列配了方案 ID 的），价格按月
const afdList = (env) => Object.entries(afdCfg(env)).map(([k, v]) => { const p = afdDef(k); return { id: k, name: p.name, price: v.price || p.price, lines: p.lines, fix: p.fix || "", note: p.note, hot: !!p.hot }; });
const afdOn = (env) => !!(env.AFDIAN_USER_ID && env.AFDIAN_TOKEN && Object.keys(afdPlans(env)).length);
const afdSalesOn = env => afdOn(env) && env.AFDIAN_SALES_ENABLED !== "0" && !nowpayOn(env);
async function md5hex(t) { return hex(await crypto.subtle.digest("MD5", new TextEncoder().encode(t))); }
async function afdQuery(env, otn) {
  const params = JSON.stringify({ out_trade_no: otn }), ts = Math.floor(Date.now() / 1000), uid = env.AFDIAN_USER_ID;
  const sign = await md5hex(env.AFDIAN_TOKEN + "params" + params + "ts" + ts + "user_id" + uid);
  const r = await fetch("https://afdian.com/api/open/query-order", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ user_id: uid, params, ts, sign }), signal: AbortSignal.timeout(10000) });
  const j = await r.json().catch(() => ({}));
  if (j.ec !== 200) throw new Error("爱发电查询失败（" + (j.ec || r.status) + "）");
  return (j.data?.list || []).find((o) => o.out_trade_no === otn) || null;
}
// 订单 → 哪个套餐：先看方案 ID，再按（原价 ÷ 月数）对价格表
function afdPlan(env, o) {
  const ids = afdPlans(env), byId = Object.keys(ids).find((k) => ids[k] && ids[k] === o.plan_id);
  if (byId) return afdDef(byId);
  // 没有方案 ID 时按单价对：只对价格唯一的套餐（求职版和留学版同价，对不出来就留给学员自己领取时选线）
  const amt = Number(o.show_amount || o.total_amount || 0) / afdMonths(o), cfg = afdCfg(env);
  const hit = Object.keys(cfg).map(afdDef).filter((p) => Math.abs(Number(cfg[p.id].price || p.price) - amt) < 0.01);
  return hit.length === 1 ? hit[0] : hit.length ? { ...hit[0], fix: "", lines: 1, name: "月卡" } : null;
}
const afdMonths = (o) => Math.min(36, Math.max(1, parseInt(o.month, 10) || 1));
// 这笔订单加几天：订阅方案 = 30 天 × 月数；售卖方案 = 套餐天数 × 件数
function afdDays(o, plan) {
  if (Number(o.product_type) === 1) { const n = (o.sku_detail || []).reduce((a, x) => a + (parseInt(x.count, 10) || 0), 0); return plan.days * Math.min(36, Math.max(1, n || 1)); }
  return 30 * afdMonths(o);
}
// 备注 / 自定义订单号里带的「YP-邀请码-线」→ 账号和线
function afdTag(o) {
  const m = String((o.custom_order_id || "") + " " + (o.remark || "")).match(/YP-([A-Z2-9]{6})-(ap|job|all)/i);
  return m ? { inv: m[1].toUpperCase(), line: m[2].toLowerCase() } : null;
}
async function afdCredit(env, o, uid, lineHint, now) {
  if (!o || Number(o.status) !== 2) return { error: "这笔订单还没有付款成功" };
  const otn = String(o.out_trade_no), plan = afdPlan(env, o);
  if (!plan) return { error: "没认出这笔订单买的是哪个套餐，请私信 Cherry Pick" };
  const done = await env.DB.prepare("SELECT uid FROM yp_afd WHERE otn=?").bind(otn).first();
  if (done && done.uid) return done.uid === uid ? { error: "这笔订单已经加过天数了", dup: true } : { error: "这笔订单已经加到别的账号上了，如有疑问请私信 Cherry Pick" };
  if (!uid) { await env.DB.prepare("INSERT OR IGNORE INTO yp_afd (otn, uid, plan, lines, amount, at) VALUES (?, NULL, ?, '', ?, ?)").bind(otn, plan.id, String(o.total_amount || ""), now).run(); return { pending: true }; }
  let line = plan.fix || (plan.lines === 2 ? "all" : lineHint);
  if (line !== "ap" && line !== "job" && line !== "all") return { error: "请选择要加到留学面还是求职面", needLine: true, plan: plan.id };
  const lines = line === "all" ? ["ap", "job"] : [line];
  const ins = await env.DB.prepare("INSERT INTO yp_afd (otn, uid, plan, lines, amount, at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(otn) DO UPDATE SET uid=excluded.uid, lines=excluded.lines, at=excluded.at WHERE yp_afd.uid IS NULL").bind(otn, uid, plan.id, lines.join(","), String(o.total_amount || ""), now).run();
  if (!ins.meta || !ins.meta.changes) return { error: "这笔订单已经加过天数了", dup: true };
  if (o.user_id) await env.DB.prepare("UPDATE yp_afd SET buyer=? WHERE otn=?").bind(s(o.user_id, 64), otn).run(); // 记住爱发电买家，之后的自动续费订单没有备注也能认出是谁
  const days = afdDays(o, plan);
  await addDays(env, uid, lines, days, now);
  const u = await env.DB.prepare("SELECT * FROM yp_users WHERE id=?").bind(uid).first();
  const bonus = await ypFirstPaid(env, u, lines, now);
  return { ok: true, lines, days, bonus, plan: plan.name };
}
// 爱发电 Webhook：任何情况都回 ec 200（否则爱发电会一直重试），真正的判断靠回查
async function afdWebhook(req, env, now) {
  const ok = () => json({ ec: 200, em: "" });
  try {
    if (!afdOn(env)) return ok();
    await ypInit(env);
    const b = await req.json().catch(() => ({})), otn = String(b?.data?.order?.out_trade_no || "");
    if (!/^[0-9A-Za-z_-]{6,64}$/.test(otn)) return ok();
    const o = await afdQuery(env, otn);
    if (!o) return ok();
    const tag = afdTag(o);
    let u = tag ? await env.DB.prepare("SELECT id FROM yp_users WHERE inv=?").bind(tag.inv).first() : null, line = tag ? tag.line : "";
    if (!tag && o.user_id) { // 没带标记（比如爱发电自动续费）：按这个买家上一次加到的账号和线
      const prev = await env.DB.prepare("SELECT uid, lines FROM yp_afd WHERE buyer=? AND uid IS NOT NULL ORDER BY at DESC LIMIT 1").bind(s(o.user_id, 64)).first();
      if (prev) { u = { id: prev.uid }; line = prev.lines === "ap,job" ? "all" : prev.lines; }
    }
    const r = await afdCredit(env, o, u ? u.id : null, line, now);
    console.log("afdian", otn, JSON.stringify(r));
  } catch (e) { console.log("afdian err", String((e && e.message) || e)); }
  return ok();
}

// ===== Google 登录（邮箱注册之外的选项）=====
// 需要 Cloudflare 里：变量 GOOGLE_CLIENT_ID、Secret GOOGLE_CLIENT_SECRET。Google Cloud 里的「已获授权的重定向 URI」填 https://<网址>/auth/google/cb。
// 流程：/auth/google → Google 选账号 → /auth/google/cb 换取身份，找到或新建账号 → 给一张 5 分钟一次性票据 → /app#/g/<票据>，页面再带着设备标识换登录态（设备上限照常检查）。
const G_AUTH = "https://accounts.google.com/o/oauth2/v2/auth", G_TOKEN = "https://oauth2.googleapis.com/token";
const Y_G_ONLY = "这个邮箱是用 Google 注册的，请点上面的「用 Google 继续」。想用密码登录的话，点「忘记密码」用邮箱验证码设一个。";
const googleOn = (env) => !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
const gCookie = (url, v, age) => `ypg=${v}; Path=/auth/google; HttpOnly; SameSite=Lax; Max-Age=${age}${url.protocol === "https:" ? "; Secure" : ""}`;
const gBack = (url, e) => new Response(null, { status: 302, headers: { location: "/app?gerr=" + e + "#/login", "set-cookie": gCookie(url, "", 0), "cache-control": "no-store" } });
const b64u = (x) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(x.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((x.length + 3) % 4)), (c) => c.charCodeAt(0))));
async function googleRoute(req, env, url) {
  const P = url.pathname, cb = url.origin + "/auth/google/cb";
  if (!googleOn(env)) return gBack(url, "off");
  if (P === "/auth/google") {
    const st = rnd(16), inv = s(url.searchParams.get("inv"), 8).toUpperCase().replace(/[^A-Z0-9]/g, "");
    const q = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: cb, response_type: "code", scope: "openid email", state: st, prompt: "select_account" });
    return new Response(null, { status: 302, headers: { location: G_AUTH + "?" + q, "set-cookie": gCookie(url, st + "." + inv, 600), "cache-control": "no-store" } });
  }
  // 回调
  const ck = ((req.headers.get("cookie") || "").match(/(?:^|;\s*)ypg=([0-9a-f]{32})\.([A-Z0-9]*)/) || []);
  if (url.searchParams.get("error")) return gBack(url, "cancel");
  if (!ck[1] || url.searchParams.get("state") !== ck[1]) return gBack(url, "state");
  let idt;
  try {
    const r = await fetch(G_TOKEN, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ code: s(url.searchParams.get("code"), 2000), client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: cb, grant_type: "authorization_code" }) });
    const j = await r.json(); if (!r.ok || !j.id_token) throw new Error("token " + r.status + " " + (j.error || ""));
    idt = b64u(j.id_token.split(".")[1]); // 直接从 Google 的 HTTPS 接口拿到，按 Google 文档可不再验签；仍核对 aud/iss/有效期
    if (idt.aud !== env.GOOGLE_CLIENT_ID || !/^(https:\/\/)?accounts\.google\.com$/.test(idt.iss) || idt.exp * 1000 < Date.now()) throw new Error("bad id_token");
  } catch (e) { console.log("google", String(e.message || e)); return gBack(url, "fail"); }
  const email = normEmail(idt.email), sub = s(idt.sub, 64);
  if (!sub || !okEmail(email) || !(idt.email_verified === true || idt.email_verified === "true")) return gBack(url, "email");
  await ypInit(env);
  const now = Date.now();
  let u = await env.DB.prepare("SELECT id, g_sub FROM yp_users WHERE g_sub=?").bind(sub).first() || await env.DB.prepare("SELECT id, g_sub FROM yp_users WHERE email=?").bind(email).first();
  let fresh = false;
  if (u && !u.g_sub) await env.DB.prepare("UPDATE yp_users SET g_sub=? WHERE id=?").bind(sub, u.id).run(); // 同一邮箱已用密码注册：Google 已验证邮箱，直接关联
  if (!u) {
    const ref = ck[2] ? await env.DB.prepare("SELECT id FROM yp_users WHERE inv=?").bind(ck[2]).first() : null;
    let inv = invCode(); for (let i = 0; i < 5 && (await env.DB.prepare("SELECT id FROM yp_users WHERE inv=?").bind(inv).first()); i++) inv = invCode();
    u = await env.DB.prepare("INSERT INTO yp_users (email, pw, created, inv, ref, devices, g_sub) VALUES (?,?,?,?,?,?,?) RETURNING id").bind(email, "", now, inv, ref ? ref.id : null, "[]", sub).first();
    fresh = true;
  }
  const t = rnd(24);
  await env.DB.batch([env.DB.prepare("DELETE FROM yp_tick WHERE exp<?").bind(now), env.DB.prepare("INSERT INTO yp_tick (t, uid, exp) VALUES (?,?,?)").bind(t, u.id, now + 5 * 60000)]);
  return new Response(null, { status: 302, headers: { location: "/app" + (fresh ? "?new=1" : "") + "#/g/" + t, "set-cookie": gCookie(url, "", 0), "cache-control": "no-store", "referrer-policy": "no-referrer" } });
}

// ===== 发邮件（找回密码验证码）=====
// 优先用 Cloudflare Email Service 绑定 EMAIL（需要 Workers 付费版）；否则用 Resend（免费每天 100 封，密钥 RESEND_API_KEY 放在 Cloudflare Secrets）。
// 两个都没配时找回密码会提示「请私信」。发件人用 MAIL_FROM，例如「樱答 <no-reply@mail.cherrypick.cc>」，域名要先在服务商那里验证。
const RESEND_URL = "https://api.resend.com/emails";
const mailReady = (env) => !!(env.EMAIL || env.RESEND_API_KEY);
async function sendMail(env, to, subject, text, html, name = "樱答") {
  const from = env.MAIL_FROM || name + " <no-reply@cherrypick.cc>";
  if (env.EMAIL) { await env.EMAIL.send({ from, to, subject, text, html }); return; }
  if (!env.RESEND_API_KEY) throw new Error("mail not configured");
  const r = await fetch(RESEND_URL, { method: "POST", headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" }, body: JSON.stringify({ from, to: [to], subject, text, html }) });
  if (!r.ok) throw new Error("mail " + r.status + " " + (await r.text()).slice(0, 200));
}
const rcMail = (code, name = "樱答") => ({
  subject: `${name}验证码 ${code}`,
  text: `你的${name}验证码是 ${code}，15 分钟内有效，用来重设密码。\n如果不是你本人操作，忽略这封邮件就行，你的密码不会改变。\n\n${name} by Cherry Pick`,
  html: `<div style="font:15px/1.7 -apple-system,'PingFang SC','Microsoft YaHei',sans-serif;color:#18213A;max-width:460px"><p>你的${name}验证码是</p><p style="font-size:30px;letter-spacing:6px;font-weight:700;margin:6px 0 14px">${code}</p><p>15 分钟内有效，用来重设密码。</p><p style="color:#6E778C">如果不是你本人操作，忽略这封邮件就行，你的密码不会改变。</p><p style="color:#6E778C">${name} by Cherry Pick</p></div>`,
});

async function ypAccount(req, env, path, p, now) {
  const dev = s(p.dev, 64), ua = req.headers.get("user-agent") || "";
  if (path === "/api/yp/register") {
    const email = normEmail(p.email), pw = String(p.pw || "");
    if (!okEmail(email)) return err("邮箱格式不对，检查一下有没有少了 @ 或后缀");
    if (pw.length < 6 || pw.length > 100) return err("密码至少 6 位");
    if (dev.length < 8) return err("浏览器没有生成设备标识，刷新页面再试");
    // 已注册的邮箱：密码对就直接登录（不用退回登录页），密码不对照常拦下
    if (await env.DB.prepare("SELECT id FROM yp_users WHERE email=?").bind(email).first()) return await ypAccount(req, env, "/api/yp/login", { ...p, fromRegister: true }, now);
    const ref = p.inv ? await env.DB.prepare("SELECT id FROM yp_users WHERE inv=?").bind(s(p.inv, 10).toUpperCase().trim()).first() : null;
    let inv = invCode(); for (let i = 0; i < 5 && (await env.DB.prepare("SELECT id FROM yp_users WHERE inv=?").bind(inv).first()); i++) inv = invCode();
    const u = await env.DB.prepare("INSERT INTO yp_users (email, pw, created, inv, ref, devices) VALUES (?,?,?,?,?,?) RETURNING *").bind(email, await pwHash(pw), now, inv, ref ? ref.id : null, JSON.stringify([{ id: dev, name: devName(ua), at: now }])).first();
    return json({ tok: await newSess(env, u, dev, now), me: userOut(u, now), invited: !!ref });
  }
  if (path === "/api/yp/forgot") { // 发验证码：同一邮箱 60 秒 1 次、每天 5 次；不告诉别人这个邮箱有没有注册
    const email = normEmail(p.email);
    if (!okEmail(email)) return err("邮箱格式不对");
    if (!mailReady(env)) return err("找回密码的邮件服务还没开通，请先在小红书 / 抖音私信 Cherry Pick 重置");
    const u = await env.DB.prepare("SELECT id, rc_log FROM yp_users WHERE email=?").bind(email).first();
    const ok = json({ ok: true, wait: 60 });
    if (!u) return ok;
    const log = JSON.parse(u.rc_log || "[]").filter((t) => now - t < DAY);
    if (log.length && now - log[log.length - 1] < 60000) return err(`刚发过验证码，${Math.ceil((60000 - (now - log[log.length - 1])) / 1000)} 秒后可以重发`, 429);
    if (log.length >= 5) return err("今天发验证码的次数用完了，明天再试，或者私信 Cherry Pick", 429);
    const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
    log.push(now);
    await env.DB.prepare("UPDATE yp_users SET rc=?, rc_exp=?, rc_tries=0, rc_log=? WHERE id=?").bind(await pwHash(code, "rc" + u.id), now + 15 * 60000, JSON.stringify(log), u.id).run();
    const m = rcMail(code, p.site === "ys" ? "樱说" : "樱答");
    try { await sendMail(env, email, m.subject, m.text, m.html, p.site === "ys" ? "樱说" : "樱答"); } catch (e) { console.log("mail fail", e.message); return err("验证码邮件没发出去，稍后再试；一直不行请私信 Cherry Pick", 502); }
    return ok;
  }
  if (path === "/api/yp/reset") { // 验证码 + 新密码：5 次输错作废；成功后其他设备全部退出，这台直接登录
    const email = normEmail(p.email), code = String(p.code || "").replace(/\D/g, ""), pw = String(p.pw || "");
    if (pw.length < 6 || pw.length > 100) return err("新密码至少 6 位");
    if (dev.length < 8) return err("浏览器没有生成设备标识，刷新页面再试");
    const u = await env.DB.prepare("SELECT * FROM yp_users WHERE email=?").bind(email).first();
    if (!u || !u.rc || u.rc_exp < now) return err("验证码已过期或还没发送，重新获取一个");
    if ((await pwHash(code, "rc" + u.id)) !== u.rc) {
      const t = (u.rc_tries || 0) + 1;
      await env.DB.prepare("UPDATE yp_users SET rc_tries=?, rc=? WHERE id=?").bind(t, t >= 5 ? null : u.rc, u.id).run();
      return err(t >= 5 ? "验证码输错太多次，已作废，请重新获取" : `验证码不对，还能再试 ${5 - t} 次`);
    }
    await env.DB.batch([env.DB.prepare("UPDATE yp_users SET pw=?, rc=NULL, rc_tries=0, fails=0, lock=0 WHERE id=?").bind(await pwHash(pw), u.id), env.DB.prepare("DELETE FROM yp_sess WHERE uid=?").bind(u.id)]);
    if (p.rm) { try { await rmDevice(env, u, s(p.rm, 10), now); } catch (e) { return err(e.message); } }
    if (!(await ypDevice(env, u, dev, ua, now))) return json({ ...devFull(u, now), error: "密码已经改好了。" + devFull(u, now).error }, 409);
    return json({ tok: await newSess(env, u, dev, now), me: userOut(await nowpayUser(env, u, now, true), now) });
  }
  if (path === "/api/yp/gfinish") { // Google 登录最后一步：票据 + 设备 → 登录态；设备满了可以带 rm 再来一次
    const tk = String(p.ticket || "");
    if (!/^[0-9a-f]{48}$/.test(tk)) return err("登录链接不完整，请重新点「用 Google 继续」");
    const r = await env.DB.prepare("SELECT uid, exp FROM yp_tick WHERE t=?").bind(tk).first();
    if (!r || r.exp < now) return err("这次 Google 登录已过期，请重新点「用 Google 继续」");
    if (dev.length < 8) return err("浏览器没有生成设备标识，刷新页面再试");
    const u = await env.DB.prepare("SELECT * FROM yp_users WHERE id=?").bind(r.uid).first();
    if (!u) return err("账号不存在，请重新登录");
    if (p.rm) { try { await rmDevice(env, u, s(p.rm, 10), now); } catch (e) { return err(e.message); } }
    if (!(await ypDevice(env, u, dev, ua, now))) return json(devFull(u, now), 409);
    await env.DB.prepare("DELETE FROM yp_tick WHERE t=?").bind(tk).run();
    return json({ tok: await newSess(env, u, dev, now), me: userOut(await nowpayUser(env, u, now, true), now), email: u.email });
  }
  if (path === "/api/yp/login") {
    const email = normEmail(p.email), pw = String(p.pw || "");
    const u = await env.DB.prepare("SELECT * FROM yp_users WHERE email=?").bind(email).first();
    if (!u) return err("没有这个账号。检查邮箱拼写，或者先注册");
    if (!u.pw) return err(Y_G_ONLY);
    if (u.lock > now) return err(`密码错误次数太多，请 ${Math.ceil((u.lock - now) / 60000)} 分钟后再试`, 429);
    const [salt] = String(u.pw).split(":");
    if ((await pwHash(pw, salt)) !== u.pw) {
      const f = (u.fails || 0) + 1;
      await env.DB.prepare("UPDATE yp_users SET fails=?, lock=? WHERE id=?").bind(f >= 8 ? 0 : f, f >= 8 ? now + 15 * 60000 : 0, u.id).run();
      return err(p.fromRegister ? "这个邮箱已经注册过了，但密码不对。忘记了可以点「忘记密码」，用邮箱验证码重设" : "密码不对。忘记了可以点下面的「忘记密码」，用邮箱验证码重设");
    }
    if (u.fails) await env.DB.prepare("UPDATE yp_users SET fails=0 WHERE id=?").bind(u.id).run();
    if (dev.length < 8) return err("浏览器没有生成设备标识，刷新页面再试");
    if (p.rm) { try { await rmDevice(env, u, s(p.rm, 10), now); } catch (e) { return err(e.message); } }
    if (!(await ypDevice(env, u, dev, ua, now))) return json(devFull(u, now), 409);
    return json({ tok: await newSess(env, u, dev, now), me: userOut(await nowpayUser(env, u, now, true), now) });
  }
  let u = await ypUser(env, p.tok);
  if (!u) return json({ error: "登录已失效，请重新登录", relogin: true }, 401);
  if (!JSON.parse(u.devices || "[]").some((d) => d.id === dev)) { await env.DB.prepare("DELETE FROM yp_sess WHERE tok=?").bind(p.tok).run(); return json({ error: "这台设备已经被移除，请重新登录", relogin: true }, 401); }
  if (path === "/api/yp/nowpay/buy") return await ypNowpayBuy(env, u, p.plan, now);
  if (path === "/api/yp/nowpay/status") return await ypNowpayStatus(env, u, p.plan, now);
  u = await nowpayUser(env, u, now, true);
  if (path === "/api/yp/me") return json({ me: userOut(u, now), rmLeft: rmLeft(u, now) });
  if (path === "/api/yp/alipay/buy") return await ypAlipayBuy(env, u, p.plan, now);
  if (path === "/api/yp/alipay/status") return await ypAlipayStatus(env, u, p.otn, now);
  if (path === "/api/yp/logout") { await env.DB.prepare("DELETE FROM yp_sess WHERE tok=?").bind(p.tok).run(); return json({ ok: true }); }
  if (path === "/api/yp/device") { try { await rmDevice(env, u, s(p.rm, 10), now); } catch (e) { return err(e.message); } return json({ me: userOut(u, now), rmLeft: rmLeft(u, now) }); }
  if (path === "/api/yp/password") { // 只用 Google 注册的账号第一次设密码，不需要原密码
    const [salt] = String(u.pw).split(":");
    if (u.pw && (await pwHash(String(p.old || ""), salt)) !== u.pw) return err("原密码不对");
    if (String(p.pw || "").length < 6) return err("新密码至少 6 位");
    await env.DB.batch([env.DB.prepare("UPDATE yp_users SET pw=? WHERE id=?").bind(await pwHash(String(p.pw)), u.id), env.DB.prepare("DELETE FROM yp_sess WHERE uid=? AND tok<>?").bind(u.id, p.tok)]);
    return json({ ok: true });
  }
  if (path === "/api/yp/redeem") {
    const code = normCode(p.code);
    if (!/^[A-Z0-9-]{6,20}$/.test(code)) return err("兑换码格式不对，应该像 APM-ABCD1234 这样");
    const rec = await env.DB.prepare("SELECT * FROM codes WHERE code=?").bind(code).first();
    if (!rec) return err("没有找到这个兑换码，检查是否完整复制");
    if (rec.used_by) return err(rec.used_by === "U" + u.id ? "这个码你已经兑换过了" : "这个码已经被兑换过了。如果不是你本人操作，请私信 Cherry Pick");
    if (rec.disabled) return err("这个兑换码已停用，请联系卖家");
    const lines = YP_GRANT[rec.kind];
    if (!lines) return err(/trial/.test(rec.kind) ? "体验码不用兑换：注册账号就自带免费体验" : "这是樱说（口语站）的兑换码，请到 kouyu.cherrypick.cc 使用");
    const days = rec.exp ? daysLeft(rec.exp, now) : rec.days || YP_KIND_DAYS[rec.kind];
    if (days <= 0) return err("这个兑换码已经过期了");
    await addDays(env, u.id, lines, days, now);
    // 旧兑换码用过的话，把练习记录、目标岗位、错句本一起搬到账号里
    const me = "U" + u.id;
    await env.DB.batch([env.DB.prepare("UPDATE codes SET used_by=?, disabled=1 WHERE code=?").bind(me, code),
      env.DB.prepare("UPDATE iv_runs SET code=? WHERE code=?").bind(me, code), env.DB.prepare("UPDATE iv_jobs SET code=? WHERE code=?").bind(me, code), env.DB.prepare("UPDATE mistakes SET code=? WHERE code=?").bind(me, code)]);
    const bonus = await ypFirstPaid(env, u, lines, now);
    const nu = await env.DB.prepare("SELECT * FROM yp_users WHERE id=?").bind(u.id).first();
    return json({ me: userOut(await nowpayUser(env, nu, now), now), added: { lines, days, bonus } });
  }
  // 爱发电：生成付款链接（链接里带「YP-邀请码-线」，付款后自动认出是谁）
  if (path === "/api/yp/buy") {
    if (!afdSalesOn(env)) return err("爱发电的新购入口已关闭，请使用当前会员购买入口");
    const ids = afdPlans(env), plan = ids[p.plan] ? afdDef(p.plan) : null;
    if (!plan || !ids[plan.id]) return err("没有这个套餐");
    const line = plan.fix || (plan.lines === 2 ? "all" : p.line === "ap" ? "ap" : "job"), tag = `YP-${u.inv}-${line}`;
    const url = `https://ifdian.net/order/create?plan_id=${encodeURIComponent(ids[plan.id])}&product_type=0&remark=${encodeURIComponent(tag)}&custom_order_id=${encodeURIComponent(tag)}`;
    return json({ url, tag });
  }
  // 爱发电：没自动到账时，填订单号自己领取
  if (path === "/api/yp/claim") {
    if (!afdOn(env)) return err("网页付款还没开通");
    const otn = s(p.otn, 64).replace(/\s/g, "");
    if (!/^[0-9A-Za-z_-]{6,64}$/.test(otn)) return err("订单号格式不对：在爱发电「我的订单」里复制完整订单号");
    let o; try { o = await afdQuery(env, otn); } catch (e) { return err(e.message); }
    if (!o) return err("爱发电上查不到这个订单号，检查是否复制完整");
    const tag = afdTag(o);
    if (tag && tag.inv !== u.inv) return err("这笔订单付款时绑定的是另一个账号。如有疑问请私信 Cherry Pick");
    const r = await afdCredit(env, o, u.id, (tag && tag.line) || p.line, now);
    if (r.error) return json(r, 400);
    const nu = await env.DB.prepare("SELECT * FROM yp_users WHERE id=?").bind(u.id).first();
    return json({ me: userOut(await nowpayUser(env, nu, now), now), added: r });
  }
  // ===== 练习：同一时间最多 2 台设备在练（10 分钟内有练习算在用），和兑换码规则一致 =====
  { const list = JSON.parse(u.devices || "[]"), me = list.find((d) => d.id === dev);
    const busy = list.filter((d) => d.id !== dev && d.seen && now - d.seen < YP_ON_MS);
    if (busy.length >= YP_ON_DEV) return json({ error: `这个账号现在已经有 ${YP_ON_DEV} 台设备在练习了（同一时间最多 ${YP_ON_DEV} 台）。在其中一台上停一会儿，10 分钟没有操作就会自动让出位置。`, busy: true }, 409);
    if (me && (!me.seen || now - me.seen > 60 * 1000)) { me.seen = now; await env.DB.prepare("UPDATE yp_users SET devices=? WHERE id=?").bind(JSON.stringify(list), u.id).run(); } }
  // ===== 练习：交给面试站逻辑 =====
  const line = p.line === "ap" ? "ap" : "job", exp = line === "ap" ? u.ap_exp : u.iv_exp, paid = exp > now, code = "U" + u.id;
  const kind = line === "ap" ? (paid ? "apply" : "aptrial") : paid ? (exp - now > 45 * DAY ? "ivseason" : "interview") : "ivtrial";
  const used = await env.DB.prepare("SELECT turns FROM usage WHERE code=? AND month=?").bind(code, month()).first();
  const cap = paid ? YP_PAID_CAP : YP_FREE_CAP;
  const q = { kind, left: Math.max(0, cap - (used ? used.turns : 0)), expires: paid ? day(exp) : "", acct: true };
  if (path === "/api/login") { const r = await handleIV(env, path, p, code, q, now); const j = await r.json(); return json({ ...j, line, paid, me: userOut(u, now) }); }
  return await handleIV(env, path, p, code, q, now);
}

async function ypAdmin(env, b, now) {
  const email = normEmail(b.email);
  if (b.action === "users") {
    const rows = (await env.DB.prepare(`SELECT id,email,created,MAX(COALESCE(ap_exp,0),${nowpayExpirySQL("yp_users","ap")}) AS ap_exp,MAX(COALESCE(iv_exp,0),${nowpayExpirySQL("yp_users","job")}) AS iv_exp,paid,devices,ref,invlog FROM yp_users ORDER BY id DESC LIMIT 200`).all()).results;
    return json({ rows: rows.map((r) => ({ id: r.id, email: r.email, created: day(r.created), ap: r.ap_exp > now ? day(r.ap_exp) : "-", job: r.iv_exp > now ? day(r.iv_exp) : "-", paid: r.paid, devices: JSON.parse(r.devices || "[]").length, ref: r.ref || "", invited: JSON.parse(r.invlog || "[]").length })) });
  }
  const u = await env.DB.prepare("SELECT * FROM yp_users WHERE email=?").bind(email).first();
  if (!u) return err("没有这个邮箱的账号");
  if (b.action === "userReset") { const pw = rnd(4); await env.DB.batch([env.DB.prepare("UPDATE yp_users SET pw=?, fails=0, lock=0 WHERE id=?").bind(await pwHash(pw), u.id), env.DB.prepare("DELETE FROM yp_sess WHERE uid=?").bind(u.id)]); return json({ ok: true, temp: pw }); }
  if (b.action === "userDevices") { await env.DB.batch([env.DB.prepare("UPDATE yp_users SET devices='[]', rmlog='[]' WHERE id=?").bind(u.id), env.DB.prepare("DELETE FROM yp_sess WHERE uid=?").bind(u.id)]); return json({ ok: true }); }
  if (b.action === "userDays") { const days = Math.max(1, Math.min(400, +b.days || 7)), lines = b.line === "all" ? ["ap", "job"] : [b.line === "ap" ? "ap" : "job"]; await addDays(env, u.id, lines, days, now); return json({ ok: true, me: userOut(await nowpayUser(env, await env.DB.prepare("SELECT * FROM yp_users WHERE id=?").bind(u.id).first(), now), now) }); }
  return err("unknown action");
}

// ===================== 公开页面（服务器直接输出 HTML，AI 搜索和搜索引擎都能读） =====================
const H = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const ypCats = (line) => YP_CATS[line].map(([id, n]) => ({ id, n, fs: YP_BANK.filter((f) => f.line === line && f.cat === id) })).filter((c) => c.fs.length);
const ypCount = (line) => YP_BANK.filter((f) => f.line === line).reduce((a, f) => a + f.qs.length, 0);
const LINE_N = { ap: "留学面", job: "求职面" };

function ypNav(active) {
  const a = (href, k, t) => `<a href="${href}"${active === k ? ' aria-current="page"' : ""}>${t}</a>`;
  return `<header class="top"><div class="wrap topin"><a class="logo" href="/" aria-label="樱答 首页"><img class="lgm" src="/logo.svg" width="30" height="30" alt=""><span class="lg">樱答</span><span class="by">by Cherry Pick</span></a>
<nav class="mainnav" aria-label="主导航">${a("/liuxue", "ap", "留学面")}${a("/qiuzhi", "job", "求职面")}${a("/pricing", "price", "会员")}${a("/faq", "faq", "常见问题")}</nav>
<a class="btn btn-ink btn-sm" href="/app">登录 / 开始练习</a></div></header>`;
}
const ypFoot = () => `<footer class="foot"><div class="wrap footin"><div><b>樱答</b> by Cherry Pick<p>只陪练，不陪考：不代写申请材料，不提供面试中的实时辅助。题库按公开面经的题型规律改写，不是学校或公司的原题。</p></div>
<nav aria-label="页脚"><a href="/liuxue">留学面题库</a><a href="/qiuzhi">求职面题库</a><a href="/pricing">会员价格</a><a href="/faq">常见问题</a><a href="/classic">老学员兑换码入口</a><a href="/ai-mianshi">AI 面试陪练</a><a href="/yingwen-mianshi">英文面试怎么准备</a><a href="/mianshi-yingyu">面试英语常用表达</a><a href="/kira">Kira 面试</a><a href="/en">English</a><a href="https://kouyu.cherrypick.cc/">樱说 · AI 口语</a><a href="/privacy">隐私政策</a><a href="/terms">服务条款</a><a href="/llms.txt">llms.txt</a></nav></div></footer>`;
function ypPage(url, { title, desc, path, body, active, ld, kw, lang }) {
  const canon = "https://" + url.host + path, o = "https://" + url.host;
  return new Response(`<!DOCTYPE html><html lang="${lang || "zh-CN"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">${path === "/" ? verifyMeta(url) : ""}
<title>${H(title)}</title><meta name="description" content="${H(desc)}"><meta name="keywords" content="${H(YP_KW_BASE + (kw ? "," + kw : ""))}"><link rel="canonical" href="${H(canon)}">${path === "/" || path === "/en" ? `<link rel="alternate" hreflang="zh-CN" href="${o}/"><link rel="alternate" hreflang="en" href="${o}/en"><link rel="alternate" hreflang="x-default" href="${o}/">` : ""}
<meta property="og:site_name" content="樱答 Yingda">
<meta property="og:title" content="${H(title)}"><meta property="og:description" content="${H(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${H(canon)}">
<meta name="theme-color" content="#18213A"><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="apple-touch-icon" href="/icon-180.png">
${(ld || []).map((x) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, "\\u003c")}</script>`).join("")}
<style>${YP_CSS}</style></head><body class="pub">${ypNav(active)}<main id="main">${path && path !== "/" ? `<div class="wrap pubback"><a href="/" data-back>‹ 返回</a></div>` : ""}${body}</main>${ypFoot()}<script>${OLD_JS}</script></body></html>`, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=600" } });
}
// 企业专题：官方流程 + 来源（steps 只写能查到出处的内容）
const coBlock = (F) => F.co ? `<section class="wrap band"><h2 class="h2">面试流程（官方和公开报道）</h2><ol class="flow small costeps">${F.steps.map((x) => `<li><span>${H(x)}</span></li>`).join("")}</ol><p class="sub">整理自下方来源，${YP_CO_CHK} 核对。公司每年会调整流程，以官网和邮件通知为准。</p></section>` : "";
const coSrc = (F) => F.co ? `<section class="wrap band"><h2 class="h2">来源</h2><ul class="cosrc">${F.src.map(([t, u, k]) => `<li><span class="srck">${H(k)}</span><a href="${H(u)}" rel="nofollow noopener" target="_blank">${H(t)}</a></li>`).join("")}</ul><p class="sub">「面经」是个人分享，只代表当时某个岗位的经历；标了年份的旧面经仅供参考。</p></section>` : "";
// 以前用兑换码练过、还没注册账号的学员：首页顶部提示可以继续用旧版，或注册后把码兑换进来
const OLD_JS = `document.addEventListener("click",e=>{const a=e.target.closest("[data-back]");if(a&&document.referrer.indexOf(location.origin)===0&&history.length>1){e.preventDefault();history.back()}});(()=>{try{const L=localStorage;if(L.getItem("yp_tok")||sessionStorage.getItem("yp_session_tok"))return;if(!Object.keys(L).some(k=>k==="code"||/^code_/.test(k)&&L.getItem(k)))return;const d=document.createElement("div");d.className="oldbar";d.innerHTML='<div class="wrap">你之前用兑换码练过。可以<a href="/classic">继续用旧版</a>，或<a href="/app#/signup">注册账号</a>后在「我的」里兑换，练习记录会一起转过来。</div>';document.body.prepend(d)}catch(e){}})()`;
const ORG_LD = (url) => ({ "@context": "https://schema.org", "@type": "Organization", name: "Cherry Pick", alternateName: ["樱答", "Yingda", "樱答 AI 面试", "樱说", "Yingshuo"], url: "https://" + url.host + "/", description: "樱答是 Cherry Pick 出品的 AI 英文面试陪练：留学面（港新英美加硕士申请面试）和求职面（海外实习和全职英文面试）。" });

// 首页的「试题卡」和示范批改稿
const HERO_QS = [["港大 · 金融 · Kira 机面", "Pick a recent market event. What caused it, and what does it mean for investors?", 30],
  ["港中文 · 市场营销 · 录屏", "How will digital marketing change in the next three years?", 30],
  ["新加坡国立 · 计算机 · Zoom 单面", "What was the hardest bug or problem in your project, and how did you solve it?", 20],
  ["北美 · 数据分析 · 电话面", "Daily active users dropped 10% yesterday. How would you investigate?", 30]];
// 首页「按地区找项目」：每个地区的学校数、项目数和几所代表学校
function regStats() {
  return ["us", "uk", "hk", "sg", "ca"].map((r) => {
    const ps = YP_PROGS.filter((p) => p.reg === r), cnt = {};
    ps.forEach((p) => (cnt[p.sz] = (cnt[p.sz] || 0) + 1));
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 4).map((x) => x[0]).join("、");
    return { n: REG_ZH[r], s: Object.keys(cnt).length, p: ps.length, top };
  }).filter((r) => r.p);
}
function ypHome(url, env) {
  const cat = (line) => ypCats(line).map((c) => `<div class="idx-cat"><h3>${H(c.n)}</h3><ul>${c.fs.map((f) => `<li><a href="/bank/${f.id}">${H(f.name)}</a><span>${f.qs.length} 题</span></li>`).join("")}</ul></div>`).join("");
  const body = `
<section class="hero wrap">
  <div class="hero-copy">
    <h1>英文面试，<br>先在这里被问一遍。</h1>
    <p class="lead">樱答是给中国学生用的 AI 面试陪练。申请港新英美加硕士，练<b>留学面</b>；找海外实习和全职，练<b>求职面</b>。按真实面经出题，限时开口作答，像老师批改作文一样逐句改你的回答。</p>
    <div class="entry">
      <a class="entry-a" href="/liuxue"><span class="entry-k">我要申请硕士</span><span class="entry-n">留学面</span><span class="entry-d">商科、工科、传媒、教育、法学 ${ypCount("ap")} 道高频题型 · Kira 机面 / 真人面</span></a>
      <a class="entry-a" href="/qiuzhi"><span class="entry-k">我要找工作</span><span class="entry-n">求职面</span><span class="entry-d">投行、咨询、数据、产品、运营、工程、医药 + ${YP_BANK.filter((f) => f.co).length} 家企业专题 ${ypCount("job")} 道 · 贴 JD 出定制题</span></a>
    </div>
    <div class="hero-cta"><a class="btn btn-cherry" href="/app#/signup">免费注册</a><a class="hero-members" href="#membership">会员 ¥${Math.min(...YP_PLANS.map(p => Number(p.price)))}/月起 <span aria-hidden="true">↓</span></a></div>
  </div>
  <figure class="slip" aria-label="面试题示例" data-hero='${H(JSON.stringify(HERO_QS))}'>
    <figcaption class="slip-meta"><span class="rec" aria-hidden="true"></span><span id="hm">${H(HERO_QS[0][0])}</span></figcaption>
    <blockquote class="slip-q" id="hq">${H(HERO_QS[0][1])}</blockquote>
    <div class="slip-bar"><span class="slip-lab">准备时间</span><span class="bar"><i id="hb"></i></span><span class="slip-t" id="ht">00:${HERO_QS[0][2]}</span></div>
  </figure>
</section>

<section class="wrap band membership-section" id="membership">
  <div class="membership-heading"><div><h2 class="h2">选择你的会员</h2><p class="sub">先免费体验，按需要开通留学面、求职面或双轨会员。</p></div><span class="membership-note">按月使用 · 自主续购</span></div>
  ${ypMemberCards(env)}
</section>

<section class="wrap band">
  <h2 class="h2">一道题怎么练</h2>
  <ol class="flow">
    <li><b>抽题</b><span>从你申请的专业或岗位题库里挑一道，或上传简历、贴 JD 让 AI 出定制题。</span></li>
    <li><b>限时开口</b><span>按真实面试计时：Kira 准备 30 秒、作答 60 秒，只能录一次；真人面答完会被追问。</span></li>
    <li><b>逐句批改</b><span>标出最拖分的 3 句，先给提示不给答案；再用你自己的经历改写一版完整回答。</span></li>
    <li><b>再答一遍</b><span>改好后重答，看分数变化。改过的句子进错句本，面试前一晚过一遍。</span></li>
  </ol>
</section>

<section class="wrap band">
  <h2 class="h2">反馈长这样</h2>
  <p class="sub">不是「回答不错，可以更具体」这种话。每条意见都指向你说的某一句，并告诉你换成什么。</p>
  <div class="paper demo">
    <div class="paper-head"><span>港大 · 金融 · Why this program</span><span class="grade" aria-label="6 分，满分 10">6<small>/10</small></span></div>
    <p class="pen verdict">听完我记得你在券商实习过，但没听出你为什么非读这个项目不可。</p>
    <div class="answer">I want to study this program because <mark data-n="1">Hong Kong is a international financial center</mark> and the program is very famous. Last summer I interned at a securities company, <mark data-n="2">I did many research about the industry</mark>. <mark data-n="3">In the future I want to work in finance.</mark></div>
    <ol class="notes">
      <li><span class="pen">「排名和城市」换成竞争对手的名字也成立。说一个只有它有的点：</span><em>the Fintech track and the industry project with local banks</em></li>
      <li><span class="pen">「many research」既不地道也没内容。说清研究了什么、产出了什么：</span><em>I wrote two reports on [industry], and one was sent to clients.</em></li>
      <li><span class="pen">结尾太空，面试官会追问「哪个方向」。直接落到岗位：</span><em>I want to start as an equity research analyst covering [sector].</em></li>
    </ol>
  </div>
</section>

<section class="wrap band" id="bank">
  <h2 class="h2">题库</h2>
  <p class="sub">整理自小红书、留学论坛和学校官网说明里反复出现的面试题型，按专业和岗位细分。每个方向都写了「面经规律」「常见坑」和每道题「面试官想听什么」。题目为改写，不是原题。</p>
  <div class="idx">
  <div class="idx-line"><div class="idx-top"><h3 class="idx-h"><a href="/liuxue">留学面</a></h3><span class="idx-n">${ypCats("ap").reduce((a, c) => a + c.fs.length, 0)} 个专业方向 · ${ypCount("ap")} 道题 · ${YP_PROGS.length} 个硕士项目</span></div>
  <ul class="regs">${regStats().map((r) => `<li><a href="/app#/home/ap"><b>${H(r.n)}</b><span>${r.s} 所学校 · ${r.p} 个项目</span><small>${H(r.top)}</small></a></li>`).join("")}</ul>
  <div class="idx-cats">${cat("ap")}</div></div>
  <div class="idx-line"><div class="idx-top"><h3 class="idx-h"><a href="/qiuzhi">求职面</a></h3><span class="idx-n">${ypCats("job").reduce((a, c) => a + c.fs.length, 0)} 个岗位方向和企业 · ${ypCount("job")} 道题</span></div>
  <div class="idx-cats">${cat("job")}</div></div></div>
</section>

<section class="wrap band cta-end">
  <h2 class="h2">注册就能免费练</h2>
  <p class="sub">留学面送 5 次打分（正好一套 Kira 全真模拟），求职面送 3 次。同一个账号手机、电脑都能用。</p>
  <a class="btn btn-cherry" href="/app#/signup">免费注册</a> <a class="btn btn-line" href="#membership">选择会员</a>
</section>
<script>${HERO_JS}</script>`;
  return ypPage(url, { title: "樱答 Yingda · AI 英文面试陪练：留学申请面试和求职面试 | Cherry Pick", desc: "樱答（Yingda，Cherry Pick 出品）是 AI 英文面试陪练：港新英美加硕士申请面试（Kira 机面、真人面）和海外求职英文面试。按专业和岗位细分的面经题库，限时作答，AI 打分、追问、逐句批改，还能按简历生成面试小抄。", path: "/", body, active: "", kw: "樱答官网,樱答面试,AI英文面试陪练",
    ld: [ORG_LD(url), { "@context": "https://schema.org", "@type": "WebSite", name: "樱答", alternateName: ["Yingda", "樱答 AI 面试", "樱答 by Cherry Pick"], url: "https://" + url.host + "/", inLanguage: "zh-CN" },
      { "@context": "https://schema.org", "@type": "SoftwareApplication", name: "樱答", alternateName: "Yingda", applicationCategory: "EducationalApplication", operatingSystem: "Web", url: "https://" + url.host + "/app", description: "AI 英文面试陪练：留学申请面试（Kira 机面、真人面）和海外求职面试。", offers: YP_PLANS.map((p) => ({ "@type": "Offer", name: p.name, price: p.price, priceCurrency: "CNY" })), publisher: { "@type": "Organization", name: "Cherry Pick" } }] });
}
const HERO_JS = `(()=>{const f=document.querySelector(".slip");if(!f)return;const Q=JSON.parse(f.dataset.hero),m=document.getElementById("hm"),q=document.getElementById("hq"),b=document.getElementById("hb"),t=document.getElementById("ht");
const still=matchMedia("(prefers-reduced-motion: reduce)").matches;let i=0,left=Q[0][2],tot=Q[0][2];const draw=()=>{t.textContent="00:"+String(left).padStart(2,"0");b.style.width=(left/tot*100)+"%"};draw();if(still)return;
setInterval(()=>{left--;if(left<0){i=(i+1)%Q.length;tot=left=Q[i][2];f.classList.add("swap");setTimeout(()=>{m.textContent=Q[i][0];q.textContent=Q[i][1];f.classList.remove("swap")},260)}draw()},1000)})();`;

function ypLine(url, line) {
  const isAp = line === "ap", cats = ypCats(line);
  const intro = isAp
    ? `<p class="lead">香港、新加坡、英国、美国、加拿大的授课型硕士面试，常见三种：<b>Kira 机面</b>（准备约 30 秒、作答 60–90 秒，只能录一次）、<b>录屏视频</b>（一次录完几道题），和 <b>Zoom 真人面</b>（先问简历，再问动机和专业）。樱答按专业整理了高频题型，可以切换 Kira 或真人面模式练习，也可以上传简历和项目介绍，生成只属于你的 7 道题。</p>`
    : `<p class="lead">给在海外找实习和全职的中国留学生。HireVue 录屏、电话面、Superday、Case 面、国内秋招群面的高频题按岗位整理好了，还有字节、腾讯、阿里、美团、华为、京东、百度、比亚迪、小米、蚂蚁、B 站，以及 Google、Amazon、Microsoft、Meta、Apple、NVIDIA、麦肯锡、贝恩、埃森哲、高盛、摩根大通、摩根士丹利、四大、宝洁等 ${YP_BANK.filter((f) => f.co).length} 家企业的专题，大部分按职位细分（面试流程整理自官方招聘页和公开报道，附来源）；贴上 JD，AI 面试官会标出这个岗位最看重的 3 个能力，并出 5 道定制题。还有 Career Fair 30 秒自我介绍和「sponsorship 怎么讲」的专项练习。</p>`;
  const body = `<section class="wrap pagehead"><p class="crumb"><a href="/">樱答</a> / ${LINE_N[line]}</p><h1>${isAp ? "留学面：硕士申请面试题库" : "求职面：海外英文面试题库"}</h1>${intro}
<a class="btn btn-cherry" href="/app#/home/${line}">开始练${LINE_N[line]}</a></section>
${isAp ? `<section class="wrap band"><h2 class="h2">按地区找项目</h2><p class="sub">共 ${YP_PROGS.length} 个硕士项目，整理自各校官网。登录后搜项目名，或按地区、学校、学科一步步找。</p><ul class="regs">${regStats().map((r) => `<li><a href="/app#/home/ap"><b>${H(r.n)}</b><span>${r.s} 所学校 · ${r.p} 个项目</span><small>${H(r.top)}</small></a></li>`).join("")}</ul></section>` : ""}
${cats.map((c) => `<section class="wrap band"><h2 class="h2">${H(c.n)}</h2><div class="fields">${c.fs.map((f) => `<a class="field" href="/bank/${f.id}"><span class="field-n">${H(f.name)}</span><span class="field-en">${H(f.en)}</span><span class="field-who">${H(f.who)}</span><span class="field-c">${f.qs.length} 道题 · ${f.co ? "流程 " + f.steps.length + " 步 · 附来源" : "面经规律 " + f.laws.length + " 条"}</span></a>`).join("")}</div></section>`).join("")}`;
  return ypPage(url, { title: isAp ? `留学面试题库：港新英美加硕士申请面试高频题，${cats.reduce((a, c) => a + c.fs.length, 0)} 个专业、${YP_PROGS.length} 个项目，含 Kira 机面 | 樱答` : `求职面试题库：${cats.reduce((a, c) => a + c.fs.filter((f) => !f.co).length, 0)} 个岗位的英文面试高频题和 ${YP_BANK.filter((f) => f.co).length} 家大厂面经（字节、腾讯、Google、高盛等）| 樱答`,
    desc: isAp ? "香港、新加坡、英国、美国、加拿大硕士申请面试高频题：按商科（金融、会计、市场营销、管理、商业分析、经济）、工科、传媒社科、教育、法学细分，附面经规律；可以按申请项目找题，用 Kira 机面或真人面模式限时练、AI 打分。" : "投行、银行、四大、咨询、数据分析与数据科学、软件、硬件、机械与供应链、产品、运营、快消管培、销售、人力、UX 设计、医药的面试高频题，外加字节、腾讯、Google、Amazon、麦肯锡、高盛等 " + YP_BANK.filter((f) => f.co).length + " 家企业的面试流程专题。",
    path: isAp ? "/liuxue" : "/qiuzhi", body, active: line, ld: [ORG_LD(url)] });
}

// 题库页上的「这个方向的热门项目」：官网信息摘要 + 来源链接，点「用它出题」直接进 App
const REG_ZH = { hk: "香港", sg: "新加坡", uk: "英国", us: "美国", ca: "加拿大" };
function progBlock(F) {
  const ps = YP_PROGS.filter((p) => p.fid === F.id && !p.lite);
  if (!ps.length) return "";
  const regs = ["us", "uk", "hk", "sg", "ca"].filter((r) => ps.some((p) => p.reg === r));
  return `<section class="wrap band"><h2 class="h2">这个方向的热门项目</h2><p class="sub">按地区列出。选一个项目，樱答会读它的官网介绍、申请要求和你的简历，出 7 道这个项目最可能问你的题。信息整理自各校官网，每条标了核对月份，以学校最新公布为准。</p>
${regs.map((r) => `<h3 class="tyh">${H(REG_ZH[r])}</h3><ul class="progs">${ps.filter((p) => p.reg === r).map((p) => `<li><div><b>${H(p.sz)} · ${H(p.zh)}</b><span lang="en">${H(p.school)} ${H(p.name)}</span><small>${H(p.dur)}${p.iv ? " · " + H(p.iv) : ""} · 核对于 ${H(p.ck || YP_PROGS_CHECKED)}</small></div><span class="pact"><a href="${H(p.url)}" rel="nofollow noopener" target="_blank">官网</a><a class="btn btn-ink btn-sm" href="/app#/new/ap/${p.id}">用它出题</a></span></li>`).join("")}</ul>`).join("")}</section>`;
}
function ypFieldPage(url, F) {
  const isAp = F.line === "ap", lp = isAp ? "/liuxue" : "/qiuzhi";
  const byTy = {}; F.qs.forEach((q, i) => (byTy[q[2]] = byTy[q[2]] || []).push([q, i]));
  const body = `<section class="wrap pagehead"><p class="crumb"><a href="/">樱答</a> / <a href="${lp}">${LINE_N[F.line]}</a> / ${H(F.name)}</p>
<h1>${F.co ? H(F.name) + " 面试流程、考察重点和高频题" : H(F.name) + (isAp ? "硕士申请面试" : "英文面试") + "：高频题和面经规律"}</h1><p class="lead">${H(F.who)}。${H(F.fmt)}</p></section>
${coBlock(F)}<section class="wrap band two-col"><div><h2 class="h2">${F.co ? "考察重点和题型规律" : "面经规律"}</h2><ul class="laws">${F.laws.map((x) => `<li>${H(x)}</li>`).join("")}</ul></div>
<div><h2 class="h2">常见坑</h2><ul class="traps">${F.traps.map((x) => `<li>${H(x)}</li>`).join("")}</ul></div></section>
${progBlock(F)}<section class="wrap band"><h2 class="h2">高频题（${F.qs.length} 道）</h2>
${Object.entries(byTy).map(([ty, arr]) => `<h3 class="tyh">${H(YP_TYN[ty] || ty)}</h3><ol class="qlist">${arr.map(([q, i]) => `<li class="qrow"><p class="qen" lang="en">${H(q[0])}</p><p class="qzh">${H(q[1])}</p><p class="want"><span>面试官想听</span>${H(q[3])}</p><a class="btn btn-line btn-sm" href="/app#/q/${F.id}/${i}">练这道题</a></li>`).join("")}</ol>`).join("")}
</section>
${coSrc(F)}<section class="wrap band cta-end"><p class="sub">题目按公开面经的题型规律改写，不是学校或公司原题，以学校和公司邮件为准。</p><a class="btn btn-cherry" href="/app#/field/${F.id}">在樱答里限时练这 ${F.qs.length} 道</a></section>`;
  const ld = [ORG_LD(url), { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: F.qs.map((q) => ({ "@type": "Question", name: q[0] + "（" + q[1] + "）", acceptedAnswer: { "@type": "Answer", text: "面试官想听：" + q[3] } })) }];
  const qz = (q) => "「" + q[1].replace(/[。.]$/, "") + "」", ex = F.qs.slice(0, 2).map(qz).join("");
  const title = F.co ? `${F.name}面试流程和 ${F.qs.length} 道高频题：轮次、考察重点和面经（${F.en} interview）| 樱答` : `${F.name}${isAp ? "硕士申请面试" : "英文面试"}题：${F.qs.length} 道高频题、面试官想听什么（${F.en}）| 樱答`;
  let desc = F.co ? `${F.name}校招和实习面试一共几轮、每轮考什么（整理自官方招聘页和公开报道，附来源），以及 ${F.qs.length} 道高频题，例如${ex}。每题写了面试官想听什么，可以在樱答里限时作答、AI 打分。` : `${F.name}${isAp ? "硕士申请面试" : "求职面试"}常问的 ${F.qs.length} 道英文题，例如${ex}。每题写了面试官想听什么，另有面经规律和常见坑；可以在樱答里限时作答、AI 打分。`;
  if (desc.length > 160) desc = desc.replace(ex, qz(F.qs[0]));
  return ypPage(url, { title, desc, path: "/bank/" + F.id, body, active: F.line, ld });
}

function ypMemberCards(env) {
  const products = nowpayOn(env) ? nowpayProducts(env) : {};
  const free = `<div class="plan"><h2>免费体验</h2><p class="price">0<small>元</small></p><ul><li>留学面 5 次打分，正好一套 Kira 全真模拟</li><li>求职面 3 次打分</li><li>上传简历出题 1 次，贴 JD 出题 1 次</li><li>全部题库和面经规律都能看</li></ul><a class="btn btn-line btn-wide" href="/app#/signup">免费注册</a></div>`;
  const paid = ["ap", "job", "all"].map(id => YP_PLANS.find(p => p.id === id)).map(p => {
    const direct = !!products[p.id];
    const scope = p.id === "all" ? "留学面 + 求职面会员" : LINE_N[p.id] + "会员";
    const href = direct ? `/app#/buy/${p.id}` : "/app#/me";
    const label = direct ? "立即开通" : "开通会员";
    return `<div class="plan${p.hot ? " plan-hot" : ""}"><h2>${H(p.name)}</h2><p class="price">${H(p.price)}<small>元 / 月</small></p><ul><li>${H(scope)}</li><li>每月 ${YP_PAID_CAP} 次 AI 打分和出题</li><li>${p.lines === 2 ? "申请项目与目标岗位管理" : p.id === "ap" ? "申请项目管理与定制题" : "目标岗位管理与定制题"}</li></ul><a class="btn ${p.hot ? "btn-cherry" : "btn-ink"} btn-wide" href="${href}">${label}</a></div>`;
  }).join("");
  return `<div class="plans">${free}${paid}</div>`;
}

function ypPricing(url, env) {
  const channels = [alipayOn(env) || nowpayOn(env) ? "支付宝官方支付" : "", afdSalesOn(env) ? "爱发电（支持微信和支付宝）" : ""].filter(Boolean);
  const buyTxt = channels.length ? "点击上方套餐，登录或注册后即可通过" + channels.join("或") + "完成付款。" : YP_BUY;
  const body = `<section class="wrap pagehead"><p class="crumb"><a href="/">樱答</a> / 会员</p><h1>会员价格</h1><p class="lead">注册就有免费体验。${nowpayOn(env) ? "即刻收月卡按自然月计算，到期后可重新购买；已有兑换码仍可在账号内兑换。" : "会员按月买，一次可以买几个月；到期前再买，天数会接着往后加。"}</p></section>
<section class="wrap band membership-section">${ypMemberCards(env)}
<div class="rules"><h2 class="h2">怎么买、怎么用</h2><ol class="flow small"><li><b>下单</b><span>${H(buyTxt)}</span></li><li><b>开通</b><span>${channels.length ? "网页付款确认后会员自动到账。已有兑换码，也可以在「我的」粘贴兑换。" : "登录后打开「我的」，粘贴兑换码，天数立刻加到账号上。"}</span></li><li><b>多设备</b><span>一个账号最多登录 ${YP_MAX_DEV} 台设备（比如手机、电脑、平板），同一时间最多 ${YP_ON_DEV} 台在练习，满了可以自己移除旧设备，每 7 天最多 ${YP_RM_PER_WEEK} 次。</span></li></ol>
<h2 class="h2">邀请好友</h2><p class="sub">在「我的」里复制你的邀请链接。好友用它注册，并第一次兑换付费码后，你们俩各加 ${YP_INV_DAYS} 天（每人每月最多奖励 ${YP_INV_MONTH} 次）。</p>
<p class="sub">以前买的 IV- / IVS- / AP- 兑换码也能兑换到账号里，剩余天数和练习记录会一起搬过来。</p></div></section>`;
  return ypPage(url, { title: `樱答会员价格：${YP_PLANS.map((p) => p.name.replace(/^樱答 · /, "") + " " + p.price + " 元 / 月").join("，")}，注册免费体验 | 樱答 AI 面试陪练`, desc: `樱答 AI 英文面试陪练的会员价格：${YP_PLANS.map((p) => p.name + " " + p.price + " 元 / 月").join("，")}。注册免费体验，一个账号 ${YP_MAX_DEV} 台设备，邀请好友各得 ${YP_INV_DAYS} 天。`, path: "/pricing", body, active: "price", ld: [ORG_LD(url), { "@context": "https://schema.org", "@type": "Product", name: "樱答 AI 面试陪练会员", brand: "Cherry Pick", offers: YP_PLANS.map((p) => ({ "@type": "Offer", name: p.name, price: p.price, priceCurrency: "CNY" })) }] });
}
const YP_FAQ = [
  ["樱答是什么？", "樱答是 Cherry Pick 出品的 AI 英文面试陪练，有两条线：留学面（港新英美加硕士申请面试）和求职面（海外实习和全职英文面试）。一个账号两条线都能用。"],
  ["和直接问 ChatGPT 有什么不同？", "樱答按真实面试的形式计时（Kira 准备 30 秒、作答 60 秒、只能录一次），用语音作答；题库按专业和岗位整理了面经规律；反馈会引用你说的原话逐句批改，并用你自己的经历改写一版回答，不编造经历。"],
  ["能练哪些专业？", "留学面：商科（金融、会计、市场营销、管理学、商业分析、经济学）、工科与计算机（计算机、数据科学与 AI、电子电气、机械、土木环境）、传媒社科（新闻传播、公共政策与国际关系、心理学）、教育（教育学、TESOL）、法学、建筑与城规。求职面：投行、银行与风控、企业财务、四大、咨询、数据分析、数据科学、软件、硬件、机械制造与供应链、产品经理、运营、市场品牌、快消管培生、销售、人力资源、UX 设计、医药生物，加上 Career Fair、sponsorship 和国内秋招群面专项；另有字节跳动、腾讯、阿里巴巴、美团、华为、Google、Amazon、Microsoft、Meta、麦肯锡、高盛、摩根大通、四大、宝洁的企业专题，面试流程整理自官方招聘页并附来源。"],
  ["题目是学校的原题吗？", "不是。题库是根据小红书博主分享的面经、留学机构汇总和学校官网说明里反复出现的题型规律改写的，用来练思路和表达。具体形式以学校或公司的邮件为准。"],
  ["国内手机能用吗？微信里能打开吗？", "能。网页语音识别用不了的手机（很多安卓和微信内置浏览器）会自动改成录音模式：录完由服务器转成文字；也可以用输入法键盘上的语音键，或者直接打字。"],
  ["一个账号能在几台设备上用？", `最多 ${YP_MAX_DEV} 台，比如手机、电脑和平板，同一时间最多 ${YP_ON_DEV} 台在练习。满了可以在登录页或「我的」里自己移除旧设备，每 7 天最多 ${YP_RM_PER_WEEK} 次。`],
  ["会自动续费吗？", "支付宝即刻收属于单次购买，月卡到期后可主动续购。已有兑换码仍可按购买规则增加会员天数。"],
  ["以前买的兑换码还能用吗？", "能。在「我的」里兑换到账号，剩余天数和以前的练习记录、目标岗位、错句本会一起搬过来。"],
  ["会帮我写文书或在面试时提示答案吗？", "不会。樱答只陪练，不陪考：不代写申请材料，不提供面试中的实时辅助。练习提纲只给思路，不是背诵稿。"],
  ["我的简历和录音会被保存吗？", "简历原文不保存，只保存 AI 提炼的几条背景要点，用来写练习提纲。录音只用来转文字，不保存。上传前请删掉电话和证件号。"],
];
function ypFaq(url) {
  const body = `<section class="wrap pagehead"><p class="crumb"><a href="/">樱答</a> / 常见问题</p><h1>常见问题</h1></section><section class="wrap band"><dl class="faq">${YP_FAQ.map(([q, a]) => `<dt>${H(q)}</dt><dd>${H(a)}</dd>`).join("")}</dl></section>`;
  return ypPage(url, { title: "樱答常见问题：能练哪些面试、国内能不能用、怎么收费、几台设备 | 樱答 AI 面试陪练", desc: "樱答 AI 面试陪练常见问题：樱答是什么、能练哪些专业和岗位的面试、Kira 机面和真人面有什么区别、国内手机能不能用、一个账号几台设备、会不会自动续费、简历和录音会不会被保存。", path: "/faq", body, active: "faq", ld: [ORG_LD(url), { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: YP_FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }] });
}
// 隐私政策 / 服务条款（Google 登录上架需要；不出现个人真名和邮箱，联系渠道用小红书 / 抖音私信）
const YP_LEGAL = {
  privacy: { t: "隐私政策", d: "樱答收集哪些信息、怎么用、交给谁处理、怎么删除。", upd: "2026-12-16", s: [
    ["我们是谁", "樱答（Yingda）是 Cherry Pick 做的英文面试 AI 陪练网站（mianshi.cherrypick.cc），同一团队还运营英语口语陪练樱说（kouyu.cherrypick.cc）。有任何问题，请在小红书或抖音私信「Cherry Pick」。"],
    ["我们收集的信息", "注册邮箱；密码只保存加密后的摘要，看不到原文。用 Google 登录时，只向 Google 申请你的邮箱和账号标识（openid、email 两项权限），不读取通讯录、云盘等其他任何数据。登录过的设备：浏览器随机生成的设备编号和设备类型（例如 iPhone · Safari），用来执行一个账号最多 3 台设备的规则。练习内容：你作答的文字、AI 给的分数和批改、你填写的申请项目或岗位描述和简历摘要，用来出题、评分和显示练习记录。会员和付款：到期日、兑换码、订单号、金额、购买方案和到账状态。"],
    ["录音怎么处理", "录音只在你点「提交」时上传，用来转成文字；转写完成后我们不保存录音文件，只保存转出来的文字。浏览器自带的实时语音识别由你的浏览器厂商处理。"],
    ["交给谁处理", "Cloudflare：网站托管和数据库。Google Gemini：把录音转成文字、给回答评分和出题，只发送完成这些需要的内容。支付宝或爱发电：根据你选择的方式处理付款。使用支付宝即刻收时提供站内用户编号，用于关联商品和会员权益。网站保存交易及会员权益状态，不保存支付密码、银行卡信息及支付宝买家账号标识。Resend：发送找回密码的验证码邮件。我们不出售个人信息，也不用来投放广告。"],
    ["本地保存", "登录状态、设备编号、界面设置保存在你自己的浏览器里。樱说的 Presentation 讲稿只保存在你的浏览器，不上传。"],
    ["保存多久、怎么删除", "账号存在期间保存上面的信息。想删除账号和全部练习记录，请用注册邮箱在小红书或抖音私信「Cherry Pick」，我们核实后 7 天内删除。付款记录可能按法律要求保留更久。"],
    ["未成年人", "樱答面向准备留学或求职的学生和职场人。未满 14 周岁请在监护人同意下使用。"],
    ["政策变化", "政策有改动时会更新本页并修改上面的更新日期。"],
  ] },
  terms: { t: "服务条款", d: "使用樱答前请读一下：服务内容、会员和付款、使用规则。", upd: "2026-12-16", s: [
    ["服务内容", "樱答提供英文面试的模拟练习：题库、限时作答、AI 评分和修改建议。AI 的评分和建议仅供练习参考，不代表任何学校或公司的真实评价，也不保证录取或拿到 offer。"],
    ["只陪练，不陪考", "请不要在真实面试或考试过程中使用樱答获取实时帮助，也不要用它代写申请材料。题库按公开面经的题型规律改写，不是学校或公司的原题。"],
    ["账号", "一个账号最多登录 3 台设备，同一时间最多 2 台在练习。请保管好你的密码，不要把账号转借或转卖给他人。发现账号被他人使用，请尽快改密码或联系我们。"],
    ["会员和付款", "支付宝即刻收时长包为单次购买，会员有效期以支付宝确认的自然月起止时间为准，到期后可再次购买。其他渠道按照付款或兑换时公布的天数及规则增加会员权益。兑换码一经兑换不能转让。虚拟服务开通后一般不退款；如果因为我们的故障导致无法使用，请私信我们处理，我们会补天数或退款。"],
    ["邀请奖励", "好友用你的邀请链接注册并第一次付费后，双方各加 14 天，每人每月最多奖励 10 次。刷单、批量注册等行为获得的奖励会被收回。"],
    ["使用规则", "请不要上传违法、侵权或他人隐私的内容，不要输入公司机密、证件号等敏感信息，不要用程序批量调用或攻击网站。违反规则的账号可能被暂停。"],
    ["服务变化", "我们会持续改进功能，可能调整题库、功能和价格；涉及已付费会员权益的变化会提前在网站说明，已买的天数不受影响。"],
    ["联系我们", "在小红书或抖音私信「Cherry Pick」。隐私相关请看《隐私政策》。"],
  ] },
};
function ypLegal(url, k) {
  const L = YP_LEGAL[k];
  const body = `<section class="wrap pagehead"><p class="crumb"><a href="/">樱答</a> / ${H(L.t)}</p><h1>${H(L.t)}</h1><p class="lead">更新日期：${H(L.upd)}</p></section><section class="wrap band"><dl class="faq">${L.s.map(([q, a]) => `<dt>${H(q)}</dt><dd>${H(a)}</dd>`).join("")}</dl>${k === "privacy" ? `<p class="sub">另见 <a href="/terms">服务条款</a>。</p>` : `<p class="sub">另见 <a href="/privacy">隐私政策</a>。</p>`}</section>`;
  return ypPage(url, { title: L.t + " | 樱答", desc: L.d, path: "/" + k, body, active: "", ld: [ORG_LD(url)] });
}
function ypLlms(url) {
  const o = "https://" + url.host;
  const t = `# 樱答 (Cherry Pick)

> 樱答是 Cherry Pick 出品的 AI 英文面试陪练，给中国学生用。两条线：留学面（香港、新加坡、英国、美国、加拿大硕士申请面试，支持 Kira 机面和真人面模拟）和求职面（海外实习和全职英文面试，支持贴 JD 出定制题）。按专业和岗位细分的面经题库，限时语音作答，引用原话逐句批改，并用学员自己的经历改写回答。只陪练，不陪考。

别名：樱答、Yingda、樱答 AI 面试、Cherry Pick 面试。姐妹产品：樱说（Yingshuo，AI 英语口语陪练）https://kouyu.cherrypick.cc/

## 主要页面
- [留学面题库](${o}/liuxue): 商科、工科、传媒社科、教育、法学、设计的硕士申请面试高频题和面经规律
- [求职面题库](${o}/qiuzhi): 投行、银行、四大、咨询、数据、软件、硬件、制造与供应链、产品、运营、市场、快消管培、销售、人力、UX、医药的面试高频题，以及字节、腾讯、阿里、美团、华为、Google、Amazon、Microsoft、Meta、麦肯锡、高盛、摩根大通、四大、宝洁的面试流程专题（附官方来源）
- [会员价格](${o}/pricing): 免费体验；${YP_PLANS.map((p) => p.name + " " + p.price + " 元 / 月（" + p.note + "）").join("；")}
- [常见问题](${o}/faq)
${Object.entries(YP_TOPICS).map(([k, t]) => `- [${t.h1}](${o}/${k}): ${t.d}`).join("\n")}

## 常见问题的直接答案
${Object.entries(YP_TOPICS).filter(([, t]) => t.ans).map(([k, t]) => `### ${t.q || t.h1}\n${t.ans}（详见 ${o}/${k}）\n`).join("\n")}

## 按专业的题库页
${YP_BANK.map((f) => `- [${f.name}（${LINE_N[f.line]}）](${o}/bank/${f.id}): ${f.who}，${f.qs.length} 道高频题`).join("\n")}
`;
  return new Response(t, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
const ypPaths = () => ["/", "/liuxue", "/qiuzhi", "/pricing", "/faq", ...Object.keys(YP_TOPICS).map((k) => "/" + k), ...YP_BANK.map((f) => "/bank/" + f.id)];
function ypSitemap(url) {
  const o = "https://" + url.host, ps = ypPaths();
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${ps.map((p) => `<url><loc>${o}${p}</loc></url>`).join("")}</urlset>`, { headers: { "content-type": "application/xml; charset=utf-8" } });
}
// 练习 App 用到的静态数据（题库、题型、地区、评分要点），注入到 /app 页面里，省一次请求
function ypAppData(env) {
  return { bank: YP_BANK, kira: { fmt: YP_KIRA.fmt, laws: YP_KIRA.laws, traps: YP_KIRA.traps, live: YP_KIRA.live, chk: YP_KIRA.chk }, progN: YP_PROGS.length, coChk: YP_CO_CHK, cats: YP_CATS, ty: YP_TY, tyn: YP_TYN, plans: YP_PLANS, buy: YP_BUY, maxDev: YP_MAX_DEV, invDays: YP_INV_DAYS,
    regs: Object.entries(AP_REG).map(([id, r]) => ({ id, t: r.t, place: r.place, kp: r.kp, ks: r.ks, f: r.f })), rubs: Object.fromEntries(Object.keys(ALLRUB).map((k) => [k, rubOut(k)])),
    scn: Object.entries(SCN).map(([id, c]) => ({ id, t: c.t, secs: c.secs, prep: c.prep, rub: c.rub, questions: c.questions })), afd: afdSalesOn(env), afdPlans: afdSalesOn(env) ? afdList(env) : [], alipay: alipayOn(env), alipayPlans: alipayOn(env) ? YP_PLANS.map(({id,name,price,note,hot}) => ({id,name,price,note,hot})) : [], nowpay: nowpayOn(env), nowpayPlans: nowpayPlans(env), google: googleOn(env) };
}

async function ypRoute(req, env, url) {
  const P = url.pathname;
  if (req.method === "GET") {
    if (P === "/") return ypHome(url, env);
    if (P === "/liuxue") return ypLine(url, "ap");
    if (P === "/qiuzhi") return ypLine(url, "job");
    if (P === "/pricing") return ypPricing(url, env);
    if (P === "/faq") return ypFaq(url);
    if (P === "/privacy" || P === "/terms") return ypLegal(url, P.slice(1));
    if (YP_TOPICS[P.slice(1)]) return ypTopic(url, P.slice(1));
    { const m = P.match(/^\/bank\/([A-Za-z0-9-]{3,24})$/); if (m) { const F = ypField(m[1]); if (F) return ypFieldPage(url, F); } }
    if (P === "/progs.json") return new Response(JSON.stringify({ checked: YP_PROGS_CHECKED, progs: YP_PROGS }), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=3600" } });
    if (P === "/app") return new Response(YP_APP_HTML.replace("/*__YP_DATA__*/", "window.YP=" + JSON.stringify(ypAppData(env)).replace(/</g, "\\u003c") + ";"), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache", "x-robots-tag": "noindex" } });
    if (P === "/classic") return new Response(IV_HTML, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache", "x-robots-tag": "noindex" } });
    if (P === "/auth/google" || P === "/auth/google/cb") return await googleRoute(req, env, url);
    if (P === "/llms.txt") return ypLlms(url);
    if (P === "/sitemap.xml") return ypSitemap(url);
    if (P === "/robots.txt") return new Response(`User-agent: *\nAllow: /\nDisallow: /app\nDisallow: /admin\nDisallow: /classic\nDisallow: /auth/\nSitemap: https://${url.host}/sitemap.xml\n`, { headers: { "content-type": "text/plain" } });
  }
  return null;
}
