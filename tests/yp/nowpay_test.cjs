require("./cf_workers_hook.cjs");
const assert = require("node:assert/strict");
const { DatabaseSync } = require("node:sqlite");
const { generateKeyPairSync, sign, verify } = require("node:crypto");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

const sqlite = new DatabaseSync(":memory:");
function statement(sql, args = []) {
  return {
    bind: (...values) => statement(sql, values),
    run: () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...args).changes) } }),
    first: () => sqlite.prepare(sql).get(...args) || null,
    all: () => ({ results: sqlite.prepare(sql).all(...args) }),
  };
}
const DB = {
  prepare: statement,
  batch(list) {
    sqlite.exec("BEGIN");
    try { const result = list.map(item => item.run()); sqlite.exec("COMMIT"); return result; }
    catch (e) { sqlite.exec("ROLLBACK"); throw e; }
  },
};
const merchant = generateKeyPairSync("rsa", { modulusLength: 2048 });
const provider = generateKeyPairSync("rsa", { modulusLength: 2048 });
const products = { ap: "DIRECT_AP", job: "DIRECT_JOB", all: "DIRECT_ALL" };
const env = { DB, ALIPAY_ENABLED: "0", ALIPAY_APP_ID: "2024001234567890",
  ALIPAY_PRIVATE_KEY: merchant.privateKey.export({ type: "pkcs8", format: "pem" }),
  ALIPAY_PUBLIC_KEY: provider.publicKey.export({ type: "spki", format: "pem" }),
  NOWPAY_ENABLED: "1", NOWPAY_PRODUCTS: JSON.stringify(products) };
const now = Date.now(), DAY = 86400000;
const chinaDate = ms => new Date(ms + 8 * 3600000).toISOString().slice(0, 19).replace("T", " ");
const originalFetch = globalThis.fetch;
const actual = new Map(), requestLog = [];
let invalidSignature = false, badPrice = false;
const canonical = p => Object.keys(p).sort().filter(k => k !== "sign" && p[k] !== "").map(k => k + "=" + p[k]).join("&");
globalThis.fetch = async (url, options) => {
  assert.equal(url, "https://openapi.alipay.com/gateway.do");
  const p = Object.fromEntries(new URLSearchParams(options.body));
  assert.ok(verify("RSA-SHA256", Buffer.from(canonical(p)), merchant.publicKey, Buffer.from(p.sign, "base64")));
  const biz = JSON.parse(p.biz_content), plan = Object.keys(products).find(k => products[k] === biz.out_product_id);
  assert.ok(plan, "only server configured product IDs are used");
  const option = { sku_id: "SKU", display_name: "月卡", price: badPrice ? "1.00" : plan === "all" ? "69.00" : "49.00", duration_period: "MONTH" };
  requestLog.push({ method: p.method, biz });
  let body = { code: "10000", capability_status: "ENABLED", charging_options: [option] };
  if (p.method.endsWith("charge.query")) body.billing_mode = "ONE_TIME_DURATION";
  else {
    assert.ok(p.method.endsWith("purchase.consult"));
    assert.match(biz.external_buyer_id, /^U\d+$/);
    const decision = actual.get(biz.external_buyer_id + ":" + plan) || "PURCHASE_REQUIRED";
    body.decision = decision;
    if (decision === "ALLOW") { body.valid_from = chinaDate(now - 60_000); body.valid_until = chinaDate(now + 31 * DAY); }
    else if (decision === "PURCHASE_REQUIRED") { body.purchase_url = "alipays://platformapi/startapp?appId=1&page=buy"; body.purchase_qr_code = "https://mobilecodec.alipay.com/show.htm?code=example"; }
  }
  const raw = JSON.stringify(body, null, 2), signature = invalidSignature ? "invalid" : sign("RSA-SHA256", Buffer.from(raw), provider.privateKey).toString("base64");
  return new Response("{" + JSON.stringify(p.method.replace(/\./g, "_") + "_response") + ":" + raw + ',"sign":' + JSON.stringify(signature) + "}", { status: 200 });
};

async function main() {
  const { default: worker } = await import(pathToFileURL(path.resolve(__dirname, "../../coach-worker/src/worker.js")));
  const api = async (route, body, config = env) => {
    const response = await worker.fetch(new Request("https://mianshi.cherrypick.cc" + route, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), config);
    return [response.status, await response.json()];
  };
  const register = async (name, inv) => {
    const dev = "test-device-" + name, [status, result] = await api("/api/yp/register", { email: name + "@example.test", pw: "test-secret", dev, inv });
    assert.equal(status, 200);
    return { tok: result.tok, dev, me: result.me, uid: sqlite.prepare("SELECT id FROM yp_users WHERE email=?").get(name + "@example.test").id };
  };
  const getMe = async u => (await api("/api/yp/me", u))[1].me;
  const buy = async (u, plan, config) => api("/api/yp/nowpay/buy", { ...u, plan, external_buyer_id: "U999", out_product_id: "forged" }, config);
  const refresh = async (u, plan) => {
    sqlite.prepare("UPDATE yp_nowpay SET checked_at=0 WHERE uid=? AND product_id=?").run(u.uid, products[plan]);
    return api("/api/yp/nowpay/status", { ...u, plan, decision: "ALLOW" });
  };
  const inviter = await register("inviter"), buyer = await register("buyer", inviter.me.inv), other = await register("other");
  const withLegacy = { ...env, AFDIAN_USER_ID: "legacy", AFDIAN_TOKEN: "test", AFDIAN_PLANS: JSON.stringify({ ap: "legacy-plan" }) };
  assert.equal((await api("/api/yp/buy", { ...buyer, plan: "ap" }, withLegacy))[0], 400);
  const app = await worker.fetch(new Request("https://mianshi.cherrypick.cc/app"), withLegacy);
  assert.match(await app.text(), /"afd":false/);
  for (const route of ["/", "/pricing"]) {
    const page = await worker.fetch(new Request("https://mianshi.cherrypick.cc" + route), env);
    const html = await page.text();
    for (const plan of Object.keys(products)) assert.ok(html.includes(`/app#/buy/${plan}"`), `${route} links directly to ${plan} checkout`);
    assert.ok(html.includes('/app#/signup"'));
  }
  assert.equal((await buy(buyer, "ap", { ...env, NOWPAY_ENABLED: "0" }))[0], 400);
  assert.equal((await buy(buyer, "forged"))[0], 400);
  badPrice = true;
  assert.equal((await buy(buyer, "ap"))[0], 400);
  badPrice = false;
  const [status, purchase] = await buy(buyer, "ap");
  assert.equal(status, 200, JSON.stringify(purchase));
  assert.match(purchase.url, /^alipays:/);
  assert.match(purchase.qr, /^https:\/\/mobilecodec\.alipay\.com/);
  assert.equal(requestLog.at(-1).biz.external_buyer_id, "U" + buyer.uid);
  assert.equal(requestLog.at(-1).biz.callback_url, "https://mianshi.cherrypick.cc/app?nowpay_plan=ap");
  assert.equal((await getMe(buyer)).ap.days, 0);
  assert.equal((await refresh(other, "ap"))[0], 404, "other users cannot confirm this purchase");
  invalidSignature = true;
  actual.set("U" + buyer.uid + ":ap", "ALLOW");
  assert.equal((await refresh(buyer, "ap"))[0], 503);
  assert.equal((await getMe(buyer)).ap.days, 0);
  invalidSignature = false;
  const [paidStatus, paid] = await refresh(buyer, "ap");
  assert.equal(paidStatus, 200, JSON.stringify(paid));
  assert.equal(paid.status, "paid");
  assert.equal(paid.me.ap.days, 45, "31 provider days plus 14 referral days");
  assert.equal(paid.me.job.days, 0);
  assert.equal((await getMe(inviter)).ap.days, 14);
  assert.equal((await refresh(buyer, "ap"))[1].me.ap.days, 45);
  assert.equal((await buy(buyer, "ap"))[1].active, true, "no early renewals");
  actual.set("U" + buyer.uid + ":ap", "DENY");
  const revoked = (await refresh(buyer, "ap"))[1];
  assert.equal(revoked.status, "denied");
  assert.equal(revoked.me.ap.days, 14, "revoking paid access preserves only earned bonus days");
  await buy(other, "job");
  actual.set("U" + other.uid + ":job", "ALLOW");
  const job = (await refresh(other, "job"))[1];
  assert.equal(job.me.ap.days, 0);
  assert.equal(job.me.job.days, 31);
  const dual = await register("dual");
  await buy(dual, "all");
  actual.set("U" + dual.uid + ":all", "ALLOW");
  const all = (await refresh(dual, "all"))[1];
  assert.equal(all.me.ap.days, 31);
  assert.equal(all.me.job.days, 31);
  sqlite.prepare("UPDATE yp_nowpay SET valid_until=?,checked_at=? WHERE uid=?").run(Date.now()-10, Date.now(), dual.uid);
  assert.equal((await getMe(dual)).ap.days, 0, "paid access expires at provider end time");
  console.log("PASS: NowPay RSA2, product binding, monthly price, account isolation, payment verification, referral idempotency, revocation, plan scopes, expiry");
}
main().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => { globalThis.fetch = originalFetch; sqlite.close(); });
