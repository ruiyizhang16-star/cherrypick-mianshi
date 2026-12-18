// 即刻收直连时长包：会员有效期以支付宝签名确认的权益为准。
const NOWPAY_METHOD = "alipay.aipay.nowpaydirect.";
const NOWPAY_REFRESH_MS = 60_000;

function nowpayProducts(env) {
  try {
    const config = JSON.parse(env.NOWPAY_PRODUCTS || "{}");
    const entries = YP_PLANS.filter(p => /^[A-Za-z0-9_-]{1,128}$/.test(config[p.id] || ""))
      .map(p => [p.id, config[p.id]]);
    if (new Set(entries.map(([, id]) => id)).size !== entries.length) return {};
    return Object.fromEntries(entries);
  } catch (e) { return {}; }
}

const nowpayCredentials = env => /^[0-9]+$/.test(env.ALIPAY_APP_ID || "") && !!(env.ALIPAY_PRIVATE_KEY && env.ALIPAY_PUBLIC_KEY);
const nowpayOn = env => env.NOWPAY_ENABLED === "1" && nowpayCredentials(env) && Object.keys(nowpayProducts(env)).length > 0;
const nowpayPlans = env => nowpayOn(env) ? YP_PLANS.filter(p => nowpayProducts(env)[p.id]).map(({id,name,price,hot}) => ({id,name,price,hot})) : [];

async function nowpayApi(env, method, biz, now) {
  const fullMethod = NOWPAY_METHOD + method;
  const p = await alipayParams(env, fullMethod, biz, now);
  const response = await fetch("https://openapi.alipay.com/gateway.do", {
    method: "POST", body: new URLSearchParams(p), signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("即刻收暂时不可用，请稍后重试");
  const raw = await response.text(), data = JSON.parse(raw), field = fullMethod.replace(/\./g, "_") + "_response";
  const signed = alipayResponseText(raw, field);
  if (!signed || !(await alipayVerify(env, signed, data.sign))) throw new Error("即刻收响应验签失败");
  const result = data[field];
  if (result?.code !== "10000") {
    console.log("nowpay api", method, result?.code, result?.sub_code);
    throw new Error("即刻收暂时不可用，请稍后重试");
  }
  return result;
}

function nowpayTime(value) {
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value || "")) return NaN;
  const time = Date.parse(value.replace(" ", "T") + "+08:00");
  return Number.isFinite(time) && alipayDate(time) === value ? time : NaN;
}

const nowpayLines = plan => plan === "all" ? ["ap", "job"] : [plan];
const nowpayRow = (env, uid, product) => env.DB.prepare("SELECT * FROM yp_nowpay WHERE uid=? AND product_id=?").bind(uid, product).first();
const nowpayRows = async (env, uid) => (await env.DB.prepare("SELECT * FROM yp_nowpay WHERE uid=?").bind(uid).all()).results;

// 与原有兑换码、爱发电等本地会员权益叠加：只使用已确认的即刻收到期时间。
function nowpayExpirySQL(alias, line) {
  return `COALESCE((SELECT MAX(valid_until) FROM yp_nowpay WHERE uid=${alias}.id AND plan IN ('${line}','all')),0)`;
}

function nowpayEffective(user, rows, now) {
  const effective = { ...user };
  for (const row of rows) {
    if (row.valid_from > now || row.valid_until <= now) continue;
    if (row.plan === "ap" || row.plan === "all") effective.ap_exp = Math.max(effective.ap_exp || 0, row.valid_until);
    if (row.plan === "job" || row.plan === "all") effective.iv_exp = Math.max(effective.iv_exp || 0, row.valid_until);
  }
  return effective;
}

// 若已确认的即刻收权益被提前撤销，保留实际额外赠送/购买的天数，移除被撤销的基础时长。
function nowpayAdjustLocal(env, row, decision, now) {
  const ap = nowpayExpirySQL("yp_users", "ap"), job = nowpayExpirySQL("yp_users", "job");
  return env.DB.prepare(`UPDATE yp_users SET
    ap_exp=CASE WHEN ap_np_anchor>MAX(?,${ap}) THEN MAX(?,${ap})+MAX(0,ap_exp-ap_np_anchor) ELSE ap_exp END,
    iv_exp=CASE WHEN iv_np_anchor>MAX(?,${job}) THEN MAX(?,${job})+MAX(0,iv_exp-iv_np_anchor) ELSE iv_exp END,
    ap_np_anchor=CASE WHEN ap_np_anchor>MAX(?,${ap}) THEN CASE WHEN ${ap}>? THEN ${ap} ELSE 0 END ELSE ap_np_anchor END,
    iv_np_anchor=CASE WHEN iv_np_anchor>MAX(?,${job}) THEN CASE WHEN ${job}>? THEN ${job} ELSE 0 END ELSE iv_np_anchor END
    WHERE id=? AND EXISTS (SELECT 1 FROM yp_nowpay WHERE uid=? AND product_id=? AND decision=? AND checked_at=?)`)
    .bind(now,now,now,now,now,now,now,now,row.uid,row.uid,row.product_id,decision,now);
}

async function nowpayRecord(env, row, result, now) {
  const decision = result.decision;
  if (!["ALLOW", "PURCHASE_REQUIRED", "DENY"].includes(decision)) throw new Error("即刻收权益状态异常");
  const from = decision === "ALLOW" ? nowpayTime(result.valid_from) : 0;
  const until = decision === "ALLOW" ? nowpayTime(result.valid_until) : 0;
  if (decision === "ALLOW" && (!Number.isFinite(from) || !Number.isFinite(until) || from > now || until <= now))
    throw new Error("即刻收会员有效期异常");
  const update = env.DB.prepare("UPDATE yp_nowpay SET decision=?,valid_from=?,valid_until=?,checked_at=? WHERE uid=? AND product_id=? AND checked_at<=?")
    .bind(decision, from, until, now, row.uid, row.product_id, now);
  const adjust = nowpayAdjustLocal(env, row, decision, now);
  if (decision === "ALLOW") {
    // 首购奖励和权益更新在同一事务内完成。重复查询不会重复增加奖励天数。
    await env.DB.batch([update, adjust, ...ypFirstPaidStatements(env, row.uid, nowpayLines(row.plan), now)]);
  } else await env.DB.batch([update, adjust]);
  return decision;
}

async function nowpayConsult(env, row, now, checkout = false) {
  if (row.app_id !== env.ALIPAY_APP_ID) throw new Error("即刻收应用配置已变更，请联系 Cherry Pick");
  const biz = { out_product_id: row.product_id, external_buyer_id: "U" + row.uid };
  if (checkout) biz.callback_url = alipayOrigin(env) + "/app?nowpay_plan=" + row.plan;
  const result = await nowpayApi(env, "purchase.consult", biz, now);
  await nowpayRecord(env, row, result, now);
  return result;
}

async function nowpayUser(env, user, now, refresh = false) {
  if (!env.NOWPAY_PRODUCTS) return user;
  let rows = await nowpayRows(env, user.id);
  if (refresh && nowpayCredentials(env)) {
    const due = rows.filter(r => r.app_id === env.ALIPAY_APP_ID && now - r.checked_at >= NOWPAY_REFRESH_MS);
    // 网络暂时不可用时，保留最后一次经签名确认的权益及原到期日。
    await Promise.allSettled(due.map(async row => {
      const lock = await env.DB.prepare("UPDATE yp_nowpay SET checked_at=? WHERE uid=? AND product_id=? AND checked_at<=?")
        .bind(now, row.uid, row.product_id, now - NOWPAY_REFRESH_MS).run();
      if (lock.meta.changes) await nowpayConsult(env, row, now);
    }));
    if (due.length) {
      rows = await nowpayRows(env, user.id);
      user = await env.DB.prepare("SELECT * FROM yp_users WHERE id=?").bind(user.id).first();
    }
  }
  return nowpayEffective(user, rows, now);
}

function nowpayMonthly(result, plan) {
  const options = result.charging_options;
  return result.capability_status === "ENABLED" && Array.isArray(options) && options.length === 1 &&
    options[0].duration_period === "MONTH" && alipayCents(options[0].price) === alipayCents(plan.price);
}

function nowpayPurchaseLinks(result) {
  try {
    const url = new URL(result.purchase_url), qr = new URL(result.purchase_qr_code);
    if (url.protocol === "alipays:" && url.hostname === "platformapi" && url.pathname === "/startapp" &&
        qr.protocol === "https:" && qr.hostname === "mobilecodec.alipay.com" && !qr.username && !qr.password) {
      return { url: result.purchase_url, qr: result.purchase_qr_code };
    }
  } catch (e) {}
  throw new Error("即刻收购买入口异常，请稍后重试");
}

async function ypNowpayBuy(env, user, planId, now) {
  if (!nowpayOn(env)) return err("即刻收尚未开通");
  const plan = YP_PLANS.find(p => p.id === planId), product = nowpayProducts(env)[planId];
  if (!plan || !product) return err("该商品暂未开通");
  const charge = await nowpayApi(env, "charge.query", { out_product_id: product }, now);
  if (charge.billing_mode !== "ONE_TIME_DURATION" || !nowpayMonthly(charge, plan)) return err("即刻收商品的月卡价格或档位尚未匹配，请联系 Cherry Pick");
  await env.DB.prepare("INSERT OR IGNORE INTO yp_nowpay (uid,product_id,plan,app_id) VALUES (?,?,?,?)")
    .bind(user.id, product, plan.id, env.ALIPAY_APP_ID).run();
  const row = await nowpayRow(env, user.id, product);
  if (row.plan !== plan.id) return err("即刻收商品配置异常，请联系 Cherry Pick");
  const result = await nowpayConsult(env, row, now, true);
  const fresh = await env.DB.prepare("SELECT * FROM yp_users WHERE id=?").bind(user.id).first();
  const effective = await nowpayUser(env, fresh, now);
  if (result.decision === "ALLOW" || nowpayLines(plan.id).every(line => (line === "ap" ? effective.ap_exp : effective.iv_exp) > now)) {
    return json({ active: true, me: userOut(effective, now) });
  }
  if (result.decision !== "PURCHASE_REQUIRED" || !nowpayMonthly(result, plan)) return err("该商品暂不可购买，请联系 Cherry Pick");
  return json({ plan: plan.id, ...nowpayPurchaseLinks(result) });
}

async function ypNowpayStatus(env, user, planId, now) {
  const product = nowpayProducts(env)[planId];
  if (!product || !nowpayCredentials(env)) return err("即刻收商品尚未开通");
  const row = await nowpayRow(env, user.id, product);
  if (!row || row.plan !== planId) return err("当前账号没有这笔购买记录", 404);
  const lock = await env.DB.prepare("UPDATE yp_nowpay SET checked_at=? WHERE uid=? AND product_id=? AND checked_at<=?")
    .bind(now, row.uid, row.product_id, now - 3000).run();
  if (lock.meta.changes) {
    try { await nowpayConsult(env, row, now); }
    catch (e) { return err("即刻收权益确认暂时不可用，请稍后刷新", 503); }
  }
  const latest = await nowpayRow(env, user.id, product);
  const fresh = await env.DB.prepare("SELECT * FROM yp_users WHERE id=?").bind(user.id).first();
  return json({ status: latest.decision === "ALLOW" && latest.valid_until > now ? "paid" : latest.decision === "DENY" ? "denied" : "pending",
    me: userOut(await nowpayUser(env, fresh, now), now) });
}
