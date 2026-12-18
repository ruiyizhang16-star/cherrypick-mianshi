// 支付宝 Vibe Pay 网页基础收款（RSA2）。金额、账号及权益只来自服务端订单。
const ALIPAY_ORDER_MS = 30 * 60 * 1000;
const alipayConfigured = env => /^[0-9]+$/.test(env.ALIPAY_APP_ID || "") &&
  /^[0-9]+$/.test(env.ALIPAY_SELLER_ID || "") && !!(env.ALIPAY_PRIVATE_KEY && env.ALIPAY_PUBLIC_KEY);
const alipayOn = env => env.ALIPAY_ENABLED === "1" && alipayConfigured(env);
const alipayGateway = env => env.ALIPAY_SANDBOX === "1" ?
  "https://openapi-sandbox.dl.alipaydev.com/gateway.do" : "https://openapi.alipay.com/gateway.do";
const alipayOrigin = env => {
  const origin = new URL(env.ALIPAY_PUBLIC_ORIGIN || "https://mianshi.cherrypick.cc");
  if (origin.protocol !== "https:" || origin.username || origin.password || origin.pathname !== "/" || origin.search || origin.hash) throw new Error("支付宝回调域名配置无效");
  return origin.origin;
};
const alipayDate = t => new Date(t + 8 * 3600000).toISOString().slice(0, 19).replace("T", " ");
const alipaySignText = (params, notify = false) => Object.keys(params).sort()
  .filter(k => k !== "sign" && (!notify || k !== "sign_type") && params[k] !== "" && params[k] != null)
  .map(k => k + "=" + params[k]).join("&");
const alipayBytes = value => Uint8Array.from(atob(value.replace(/-----[^-]+-----|\s/g, "")), c => c.charCodeAt(0));
const alipayRSA = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };

async function alipaySign(env, params) {
  const key = await crypto.subtle.importKey("pkcs8", alipayBytes(env.ALIPAY_PRIVATE_KEY), alipayRSA, false, ["sign"]);
  const sig = await crypto.subtle.sign(alipayRSA.name, key, new TextEncoder().encode(alipaySignText(params)));
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
}

async function alipayVerify(env, value, sign) {
  if (!sign) return false;
  try {
    const key = await crypto.subtle.importKey("spki", alipayBytes(env.ALIPAY_PUBLIC_KEY), alipayRSA, false, ["verify"]);
    return await crypto.subtle.verify(alipayRSA.name, key, alipayBytes(sign), new TextEncoder().encode(value));
  } catch (e) { return false; }
}

async function alipayParams(env, method, biz, now, extra = {}) {
  const p = { app_id: env.ALIPAY_APP_ID, method, charset: "utf-8", format: "JSON", sign_type: "RSA2",
    timestamp: alipayDate(now), version: "1.0", biz_content: JSON.stringify(biz), ...extra };
  p.sign = await alipaySign(env, p);
  return p;
}

// 用整数分核对金额，拒绝没有明确到分的异常值。
function alipayCents(value) {
  const m = String(value ?? "").match(/^(\d{1,9})(?:\.(\d{1,2}))?$/);
  return m ? Number(m[1]) * 100 + Number((m[2] || "").padEnd(2, "0")) : null;
}

const alipayPaid = status => status === "TRADE_SUCCESS" || status === "TRADE_FINISHED";
const alipayOrder = (env, otn) => env.DB.prepare("SELECT * FROM yp_alipay WHERE otn=?").bind(otn).first();
const alipaySameMerchant = (env, order) => order.app_id === env.ALIPAY_APP_ID && order.seller_id === env.ALIPAY_SELLER_ID;
const alipayValidTrade = (order, trade) => trade.out_trade_no === order.otn &&
  alipayCents(trade.total_amount) === order.amount && /^[0-9A-Za-z_-]{6,64}$/.test(trade.trade_no || "") &&
  (!order.trade_no || order.trade_no === trade.trade_no);

async function alipayPayUrl(env, order, now) {
  const origin = alipayOrigin(env), plan = YP_PLANS.find(p => p.id === order.plan);
  const biz = { out_trade_no: order.otn, total_amount: (order.amount / 100).toFixed(2),
    subject: plan.name + " · " + order.days + " 天", product_code: "FAST_INSTANT_TRADE_PAY",
    time_expire: alipayDate(order.created + ALIPAY_ORDER_MS) };
  const params = await alipayParams(env, "alipay.trade.page.pay", biz, now, {
    notify_url: origin + "/api/alipay/notify", return_url: origin + "/app?alipay_order=" + order.otn,
  });
  return alipayGateway(env) + "?" + new URLSearchParams(params);
}

// 网关响应的签名覆盖响应对象的原始 JSON，不能 parse 后再 stringify。
function alipayResponseText(raw, field) {
  const match = new RegExp('"' + field + '"\\s*:\\s*(?=\\{)').exec(raw);
  if (!match) return "";
  const start = match.index + match[0].length;
  let depth = 0, quoted = false, escaped = false;
  for (let i = start; i < raw.length; i++) {
    const c = raw[i];
    if (quoted) {
      if (escaped) escaped = false;
      else if (c === "\\") escaped = true;
      else if (c === '"') quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return raw.slice(start, i + 1);
  }
  return "";
}

async function alipayQuery(env, otn, now) {
  const params = await alipayParams(env, "alipay.trade.query", { out_trade_no: otn }, now);
  const response = await fetch(alipayGateway(env), { method: "POST", body: new URLSearchParams(params), signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error("支付宝查单暂时不可用");
  const raw = await response.text(), data = JSON.parse(raw), field = "alipay_trade_query_response";
  const signed = alipayResponseText(raw, field);
  if (!signed || !(await alipayVerify(env, signed, data.sign))) throw new Error("支付宝查单验签失败");
  const trade = data[field];
  if (trade.code === "40004" && trade.sub_code === "ACQ.TRADE_NOT_EXIST") return null;
  if (trade.code !== "10000") throw new Error("支付宝查单暂时不可用");
  if (trade.out_trade_no !== otn) throw new Error("支付宝查单订单号不匹配");
  return trade;
}

async function alipayCredit(env, order, trade, now) {
  if (!alipayValidTrade(order, trade) || !alipayPaid(trade.trade_status)) throw new Error("支付宝订单校验失败");
  if (order.status === "paid") return;
  if (order.status !== "pending") throw new Error("订单状态需要人工核对");
  const lines = [...(order.ap ? ["ap"] : []), ...(order.job ? ["job"] : [])];
  // applying 只存在于事务内部；重复通知的第二个事务不会触发任何权益修改。
  await env.DB.batch([
    env.DB.prepare("UPDATE yp_alipay SET status='applying', trade_no=?, paid_at=? WHERE otn=? AND status='pending' AND EXISTS (SELECT 1 FROM yp_users WHERE id=yp_alipay.uid)")
      .bind(trade.trade_no, now, order.otn),
    ypGrantDaysStatement(env, order.uid, lines, order.days, now, order.otn),
    ...ypFirstPaidStatements(env, order.uid, lines, now, order.otn),
    env.DB.prepare("UPDATE yp_alipay SET status='paid' WHERE otn=? AND status='applying'").bind(order.otn),
  ]);
  const applied = await alipayOrder(env, order.otn);
  if (applied?.status !== "paid" || applied.trade_no !== trade.trade_no) throw new Error("会员尚未入账");
}

async function alipayReconcile(env, order, now) {
  if (!alipaySameMerchant(env, order)) throw new Error("订单对应的支付宝应用已变更");
  if (order.status !== "pending" || now - order.checked_at < 10000) return order;
  const lock = await env.DB.prepare("UPDATE yp_alipay SET checked_at=? WHERE otn=? AND status='pending' AND checked_at<=?")
    .bind(now, order.otn, now - 10000).run();
  if (!lock.meta.changes) return await alipayOrder(env, order.otn);
  const trade = await alipayQuery(env, order.otn, now);
  if (trade) {
    if (!alipayValidTrade(order, trade) || (trade.seller_id && trade.seller_id !== order.seller_id)) throw new Error("支付宝订单校验失败");
    if (alipayPaid(trade.trade_status)) await alipayCredit(env, order, trade, now);
    else if (trade.trade_status === "TRADE_CLOSED") await env.DB.prepare("UPDATE yp_alipay SET status='closed' WHERE otn=? AND status='pending'").bind(order.otn).run();
  } else if (now >= order.created + ALIPAY_ORDER_MS) {
    await env.DB.prepare("UPDATE yp_alipay SET status='closed' WHERE otn=? AND status='pending'").bind(order.otn).run();
  }
  return await alipayOrder(env, order.otn);
}

async function ypAlipayBuy(env, user, planId, now) {
  if (!alipayOn(env)) return err("支付宝网页支付还没开通");
  const plan = YP_PLANS.find(p => p.id === planId);
  if (!plan) return err("没有这个套餐");
  let order = await env.DB.prepare("SELECT * FROM yp_alipay WHERE uid=? AND plan=? AND status='pending'").bind(user.id, plan.id).first();
  if (order && now >= order.created + ALIPAY_ORDER_MS) {
    order = await alipayReconcile(env, order, now);
    if (order.status === "paid") return json({ paid: true, otn: order.otn });
    if (order.status === "pending") return err("上一次付款正在核对，请稍后再试");
    order = null;
  }
  if (!order) {
    const otn = "YP" + rnd(16);
    await env.DB.prepare("INSERT OR IGNORE INTO yp_alipay (otn,uid,plan,amount,days,ap,job,app_id,seller_id,created) VALUES (?,?,?,?,?,?,?,?,?,?)")
      .bind(otn, user.id, plan.id, alipayCents(plan.price), plan.days, +(plan.fix !== "job"), +(plan.fix !== "ap"), env.ALIPAY_APP_ID, env.ALIPAY_SELLER_ID, now).run();
    order = await env.DB.prepare("SELECT * FROM yp_alipay WHERE uid=? AND plan=? AND status='pending'").bind(user.id, plan.id).first();
  }
  if (!order || !alipaySameMerchant(env, order)) return err("上一笔订单需要核对，请稍后再试");
  return json({ otn: order.otn, url: await alipayPayUrl(env, order, now) });
}

async function ypAlipayStatus(env, user, otn, now) {
  if (!alipayConfigured(env)) return err("支付宝网页支付还没开通");
  if (!/^YP[0-9a-f]{32}$/.test(otn || "")) return err("订单号不正确");
  const order = await alipayOrder(env, otn);
  if (!order || order.uid !== user.id) return err("没有找到这笔订单", 404);
  let current = order;
  try { current = await alipayReconcile(env, order, now); }
  catch (e) { console.log("alipay query", order.otn, e.message); }
  const fresh = await env.DB.prepare("SELECT * FROM yp_users WHERE id=?").bind(user.id).first();
  return json({ status: current.status, me: userOut(await nowpayUser(env, fresh, now), now), days: current.days, plan: current.plan });
}

async function alipayNotify(req, env, now) {
  const reply = success => new Response(success ? "success" : "fail", { headers: { "content-type": "text/plain; charset=utf-8" } });
  if (!alipayConfigured(env)) return reply(false);
  try {
    if (!(req.headers.get("content-type") || "").toLowerCase().startsWith("application/x-www-form-urlencoded")) return reply(false);
    const raw = await req.text();
    if (raw.length > 65536) return reply(false);
    const entries = [...new URLSearchParams(raw)], p = Object.fromEntries(entries);
    if (entries.length !== Object.keys(p).length || (p.sign_type && p.sign_type !== "RSA2") ||
      !(await alipayVerify(env, alipaySignText(p, true), p.sign))) return reply(false);
    if (!/^YP[0-9a-f]{32}$/.test(p.out_trade_no || "")) return reply(false);
    await ypInit(env);
    const order = await alipayOrder(env, p.out_trade_no);
    if (!order || !alipaySameMerchant(env, order) || p.app_id !== order.app_id ||
      p.seller_id !== order.seller_id || !alipayValidTrade(order, p)) return reply(false);
    if (p.gmt_refund || (p.out_biz_no && alipayCents(p.refund_fee) > 0)) {
      // 退款由商家处理会员剩余天数，退款通知绝不能被当作新的付款。
      await env.DB.prepare("UPDATE yp_alipay SET status='refund_review' WHERE otn=? AND status IN ('pending','paid')").bind(order.otn).run();
    } else if (p.out_biz_no) {
      return reply(true);
    } else if (alipayPaid(p.trade_status)) {
      if (order.status === "refund_review") return reply(true);
      await alipayCredit(env, order, p, now);
    } else if (p.trade_status === "TRADE_CLOSED") {
      await env.DB.prepare("UPDATE yp_alipay SET status='closed' WHERE otn=? AND status='pending'").bind(order.otn).run();
    }
    return reply(true);
  } catch (e) {
    console.log("alipay notify", String(e.message || e));
    return reply(false);
  }
}
