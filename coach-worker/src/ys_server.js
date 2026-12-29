// 樱说和樱答共用登录系统，分别验证各自的即刻收商品和付费权益。
const YS_MONTHLY = { price: 49 };
const YS_GRACE_MS = 10 * 60_000;
// 免费试用：每个账号每月 30 次 AI 对话（约 2 场情景对话），改这里即可。
// 防重复注册：一台设备只给第一个账号试用；同一网络 30 天内最多 3 个账号试用。
const YS_FREE_CAP = 30, YS_TRIAL_PER_IP = 3;
const YS_CALLBACK = "https://kouyu.cherrypick.cc/?nowpay=1";

function ysProduct(env) {
  const id = (env.NOWPAY_KOUYU_PRODUCT || "").trim();
  return /^DIRECT_[A-Za-z0-9_-]{1,121}$/.test(id) && !Object.values(nowpayProducts(env)).includes(id) ? id : "";
}

const ysConfigured = env => !!ysProduct(env) && nowpayCredentials(env);
const ysPage = (env, url) => seoPage(APP_HTML.replace("/*__YS_BILLING__*/false", String(ysConfigured(env))), url);

let ysReady;
function ysInit(env) {
  ysReady ||= (async () => {
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS ys_nowpay (
      uid INTEGER NOT NULL, product_id TEXT NOT NULL, app_id TEXT NOT NULL,
      decision TEXT, valid_from INTEGER NOT NULL DEFAULT 0, valid_until INTEGER NOT NULL DEFAULT 0,
      checked_at INTEGER NOT NULL DEFAULT 0, requested_at INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY(uid, product_id, app_id)
    )`).run();
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS ys_trial (
      uid INTEGER PRIMARY KEY, dev TEXT NOT NULL, ip TEXT NOT NULL, at INTEGER NOT NULL
    )`).run();
  })().catch(e => { ysReady = null; throw e; });
  return ysReady;
}

const ysBinding = (env, u) => [u.id, ysProduct(env), env.ALIPAY_APP_ID];
const ysRow = (env, u) => env.DB.prepare("SELECT * FROM ys_nowpay WHERE uid=? AND product_id=? AND app_id=?").bind(...ysBinding(env, u)).first();
const ysActive = (row, now) => row?.decision === "ALLOW" && row.valid_from <= now && row.valid_until > now;
const ysFresh = (row, now) => row && now - row.checked_at < NOWPAY_REFRESH_MS;

async function ysUser(env, p) {
  const dev = s(p.dev, 64);
  if (!/^[0-9a-f]{64}$/.test(p.tok || "") || dev.length < 8) return null;
  await ypInit(env);
  return env.DB.prepare(`SELECT u.id, u.email FROM yp_sess t JOIN yp_users u ON u.id=t.uid
    WHERE t.tok=? AND t.dev=? AND EXISTS (SELECT 1 FROM json_each(u.devices) d WHERE json_extract(d.value,'$.id')=t.dev)`)
    .bind(p.tok, dev).first();
}

async function ysIp(req) {
  const ip = req.headers.get("cf-connecting-ip") || "";
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("ys-trial:" + ip));
  return [...new Uint8Array(h)].slice(0, 8).map(x => x.toString(16).padStart(2, "0")).join("");
}

// 返回 "" 表示可以试用；否则是不能试用的原因。claim=true 时第一次试用会登记设备和网络。
async function ysTrial(env, req, u, dev, now, claim) {
  if (await env.DB.prepare("SELECT 1 FROM ys_trial WHERE uid=?").bind(u.id).first()) return "";
  if (await env.DB.prepare("SELECT 1 FROM ys_trial WHERE dev=? AND uid<>?").bind(dev, u.id).first())
    return "这台设备已经有别的账号用过免费试用了";
  const ip = await ysIp(req);
  const n = (await env.DB.prepare("SELECT COUNT(*) AS n FROM ys_trial WHERE ip=? AND at>?").bind(ip, now - 30 * DAY).first()).n;
  if (n >= YS_TRIAL_PER_IP) return "这个网络最近注册试用的账号太多了";
  if (claim) await env.DB.prepare("INSERT OR IGNORE INTO ys_trial (uid, dev, ip, at) VALUES (?,?,?,?)").bind(u.id, dev, ip, now).run();
  return "";
}

const ysUsed = async (env, u) => (await env.DB.prepare("SELECT turns FROM usage WHERE code=? AND month=?").bind("ys:user:" + u.id, month()).first())?.turns || 0;

let ysOfferCache;
async function ysOffer(env, now) {
  if (!ysConfigured(env) || env.NOWPAY_ENABLED !== "1") return false;
  const product = ysProduct(env), key = env.ALIPAY_APP_ID + ":" + product;
  if (ysOfferCache?.key === key && ysOfferCache.until > now) return ysOfferCache.result;
  // 只缓存结果本身，不跨请求共用未完成的 Promise（Workers 不允许跨请求等待 I/O）。
  const result = await nowpayApi(env, "charge.query", { out_product_id: product }, now)
    .then(charge => charge.billing_mode === "ONE_TIME_DURATION" && nowpayMonthly(charge, YS_MONTHLY))
    .catch(() => false);
  ysOfferCache = { key, until: now + (result ? NOWPAY_REFRESH_MS : 10_000), result };
  return result;
}

async function ysConsult(env, u, now, checkout) {
  const binding = ysBinding(env, u);
  const lock = await env.DB.prepare(`UPDATE ys_nowpay SET requested_at=?
    WHERE uid=? AND product_id=? AND app_id=? AND requested_at<=?`).bind(now, ...binding, now - 3000).run();
  if (!lock.meta.changes) return null;
  const biz = { out_product_id: binding[1], external_buyer_id: "YS" + u.id };
  if (checkout) biz.callback_url = YS_CALLBACK;
  const result = await nowpayApi(env, "purchase.consult", biz, now);
  const decision = result.decision;
  if (!["ALLOW", "PURCHASE_REQUIRED", "DENY"].includes(decision)) throw new Error("即刻收权益状态异常");
  const from = decision === "ALLOW" ? nowpayTime(result.valid_from) : 0;
  const until = decision === "ALLOW" ? nowpayTime(result.valid_until) : 0;
  if (decision === "ALLOW" && (!Number.isFinite(from) || !Number.isFinite(until) || from >= until))
    throw new Error("即刻收会员有效期异常");
  const update = await env.DB.prepare(`UPDATE ys_nowpay SET decision=?, valid_from=?, valid_until=?, checked_at=?
    WHERE uid=? AND product_id=? AND app_id=? AND requested_at=?`).bind(decision, from, until, now, ...binding, now).run();
  return update.meta.changes ? result : null;
}

async function ysRefresh(env, u, now, force) {
  const row = await ysRow(env, u);
  if (!row || (!force && ysFresh(row, now))) return row;
  if (!force && !ysActive(row, now)) return row;
  await ysConsult(env, u, now, false);
  return await ysRow(env, u);
}

const ysState = (u, row, now) => ysActive(row, now) && ysFresh(row, now)
  ? { email: u.email, status: "paid", expires: day(row.valid_until) }
  : { email: u.email, status: row?.decision === "DENY" ? "denied" : row?.decision === "PURCHASE_REQUIRED" ? "unpaid" : "inactive" };

async function ysFull(env, req, u, row, p, now) {
  const state = ysState(u, row, now), used = await ysUsed(env, u);
  if (state.status === "paid") state.left = Math.max(0, DEFAULT_CAP - used);
  else {
    const why = await ysTrial(env, req, u, s(p.dev, 64), now, false);
    state.free = { cap: YS_FREE_CAP, left: why ? 0 : Math.max(0, YS_FREE_CAP - used), why };
  }
  return state;
}

async function ysAccount(req, env, path) {
  if (!ysConfigured(env)) return err("樱说月卡暂未开放", 404);
  const p = await req.json(), now = Date.now();
  const action = path.slice("/api/ys/".length);
  if (action === "offer") return json({ available: await ysOffer(env, now) });
  if (["register", "login", "forgot", "reset"].includes(action)) {
    await ypInit(env);
    const response = await ypAccount(req, env, "/api/yp/" + action, {
      email: p.email, pw: p.pw, dev: p.dev, rm: p.rm, code: p.code, site: "ys",
    }, now);
    if (!response.ok || action === "forgot") return response;
    return json({ tok: (await response.json()).tok });
  }
  if (!["buy", "status", "logout", "me", "device", "password"].includes(action)) return err("找不到该功能", 404);
  const u = await ysUser(env, p);
  if (!u) return err("登录已失效，请重新登录", 401);
  if (action === "logout") {
    await env.DB.prepare("DELETE FROM yp_sess WHERE tok=?").bind(p.tok).run();
    return json({ ok: true });
  }
  if (["me", "device", "password"].includes(action)) { // 个人中心：设备列表、移除设备、改密码，复用樱答账号接口
    await ypInit(env);
    const r = await ypAccount(req, env, "/api/yp/" + action, { tok: p.tok, dev: p.dev, rm: p.rm, old: p.old, pw: p.pw }, now);
    const j = await r.json();
    if (!r.ok) return json({ error: j.error }, r.status);
    return json(action === "password" ? { ok: true } : { devices: j.me.devices, rmLeft: j.rmLeft, hasPw: j.me.hasPw, here: s(p.dev, 64).slice(0, 10) });
  }
  await ysInit(env);
  if (action === "status") {
    let row;
    try { row = await ysRefresh(env, u, now, true); } catch (e) { row = await ysRow(env, u); }
    return json(await ysFull(env, req, u, row, p, Date.now()));
  }

  if (!await ysOffer(env, now)) return err("樱说月卡暂不可购买，请稍后重试", 503);
  await env.DB.prepare("INSERT OR IGNORE INTO ys_nowpay (uid,product_id,app_id) VALUES (?,?,?)").bind(...ysBinding(env, u)).run();
  const result = await ysConsult(env, u, Date.now(), true);
  const state = await ysFull(env, req, u, await ysRow(env, u), p, Date.now());
  if (state.status === "paid") return json(state);
  if (!result) return err("正在确认月卡状态，请几秒后再试", 429);
  if (result.decision !== "PURCHASE_REQUIRED" || !nowpayMonthly(result, YS_MONTHLY))
    return err("樱说月卡暂不可购买，请联系 Cherry Pick");
  return json({ ...state, ...nowpayPurchaseLinks(result) });
}

async function ysPractice(env, req, p, now) {
  if (!ysConfigured(env)) return err("樱说月卡暂未开放", 503);
  const dev = s(p.device, 64);
  const u = await ysUser(env, { tok: p.tok, dev });
  if (!u) return err("登录已失效，请重新登录", 401);
  await ysInit(env);
  let row;
  try { row = await ysRefresh(env, u, now, false); }
  catch (e) { row = await ysRow(env, u); } // 支付宝临时不可用时，按下面的宽限期处理
  const checked = Date.now();
  // 使用仅由服务端生成且不可能是兑换码的键，复用原有的进度、错题和用量；试用和月卡共用同一份进度。
  const code = "ys:user:" + u.id, used = await ysUsed(env, u);
  // 同一时间多个请求抢核对锁、或支付宝接口偶尔超时，不应打断练习：10 分钟内核对过就放行。
  if (ysActive(row, checked) && checked - row.checked_at <= YS_GRACE_MS)
    return { code, q: { kind: "member", used, cap: DEFAULT_CAP, left: Math.max(0, DEFAULT_CAP - used), expires: day(row.valid_until) } };
  // 没开月卡：可以浏览场景、俚语和进度；AI 对话按免费试用额度计。
  const why = await ysTrial(env, req, u, dev, checked, true);
  const cap = why ? 0 : YS_FREE_CAP;
  return { code, q: { kind: "trial", trial: true, why, used, cap, left: Math.max(0, cap - used), expires: "免费试用" } };
}
