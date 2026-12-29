// 樱说和樱答共用登录系统，分别验证各自的即刻收商品和付费权益。
const YS_MONTHLY = { price: 49 };
const YS_GRACE_MS = 10 * 60_000;
const YS_CALLBACK = "https://kouyu.cherrypick.cc/?nowpay=1";

function ysProduct(env) {
  const id = (env.NOWPAY_KOUYU_PRODUCT || "").trim();
  return /^DIRECT_[A-Za-z0-9_-]{1,121}$/.test(id) && !Object.values(nowpayProducts(env)).includes(id) ? id : "";
}

const ysConfigured = env => !!ysProduct(env) && nowpayCredentials(env);
const ysPage = (env, url) => seoPage(APP_HTML.replace("/*__YS_BILLING__*/false", String(ysConfigured(env))), url);

let ysReady;
function ysInit(env) {
  ysReady ||= Promise.resolve(env.DB.prepare(`CREATE TABLE IF NOT EXISTS ys_nowpay (
    uid INTEGER NOT NULL, product_id TEXT NOT NULL, app_id TEXT NOT NULL,
    decision TEXT, valid_from INTEGER NOT NULL DEFAULT 0, valid_until INTEGER NOT NULL DEFAULT 0,
    checked_at INTEGER NOT NULL DEFAULT 0, requested_at INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY(uid, product_id, app_id)
  )`).run()).catch(e => { ysReady = null; throw e; });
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

async function ysAccount(req, env, path) {
  if (!ysConfigured(env)) return err("樱说月卡暂未开放", 404);
  const p = await req.json(), now = Date.now();
  const action = path.slice("/api/ys/".length);
  if (action === "offer") return json({ available: await ysOffer(env, now) });
  if (["register", "login", "forgot", "reset"].includes(action)) {
    if (action === "register" && !await ysOffer(env, now)) return err("樱说月卡暂不可购买", 503);
    await ypInit(env);
    const response = await ypAccount(req, env, "/api/yp/" + action, {
      email: p.email, pw: p.pw, dev: p.dev, rm: p.rm, code: p.code,
    }, now);
    if (!response.ok || action === "forgot") return response;
    return json({ tok: (await response.json()).tok });
  }
  if (!["buy", "status", "logout"].includes(action)) return err("找不到该功能", 404);
  const u = await ysUser(env, p);
  if (!u) return err("登录已失效，请重新登录", 401);
  if (action === "logout") {
    await env.DB.prepare("DELETE FROM yp_sess WHERE tok=?").bind(p.tok).run();
    return json({ ok: true });
  }
  await ysInit(env);
  if (action === "status") return json(ysState(u, await ysRefresh(env, u, now, true), Date.now()));

  if (!await ysOffer(env, now)) return err("樱说月卡暂不可购买，请稍后重试", 503);
  await env.DB.prepare("INSERT OR IGNORE INTO ys_nowpay (uid,product_id,app_id) VALUES (?,?,?)").bind(...ysBinding(env, u)).run();
  const result = await ysConsult(env, u, Date.now(), true);
  const state = ysState(u, await ysRow(env, u), Date.now());
  if (state.status === "paid") return json(state);
  if (!result) return err("正在确认月卡状态，请几秒后再试", 429);
  if (result.decision !== "PURCHASE_REQUIRED" || !nowpayMonthly(result, YS_MONTHLY))
    return err("樱说月卡暂不可购买，请联系 Cherry Pick");
  return json({ ...state, ...nowpayPurchaseLinks(result) });
}

async function ysPractice(env, p, now) {
  if (!ysConfigured(env)) return err("樱说月卡暂未开放", 503);
  const u = await ysUser(env, { tok: p.tok, dev: p.device });
  if (!u) return err("登录已失效，请重新登录", 401);
  await ysInit(env);
  let row;
  try { row = await ysRefresh(env, u, now, false); }
  catch (e) { row = await ysRow(env, u); } // 支付宝临时不可用时，按下面的宽限期处理
  const checked = Date.now();
  if (!ysActive(row, checked)) return err("请开通樱说月卡，或用兑换码进入练习", 403);
  // 同一时间多个请求抢核对锁、或支付宝接口偶尔超时，不应打断练习：10 分钟内核对过就放行。
  if (checked - row.checked_at > YS_GRACE_MS) return err("正在核对月卡状态，请稍后再试", 503);
  // 使用仅由服务端生成且不可能是兑换码的键，复用原有的进度、错题和用量。
  const code = "ys:user:" + u.id;
  const used = (await env.DB.prepare("SELECT turns FROM usage WHERE code=? AND month=?").bind(code, month()).first())?.turns || 0;
  return { code, q: { kind: "member", used, cap: DEFAULT_CAP, left: Math.max(0, DEFAULT_CAP - used), expires: day(row.valid_until) } };
}
