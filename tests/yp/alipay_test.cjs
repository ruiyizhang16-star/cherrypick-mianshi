require("./cf_workers_hook.cjs");
// Local payment test: real RSA2 signatures, the built Worker, SQLite transactions, mocked Alipay gateway.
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
    try {
      const result = list.map(item => item.run());
      sqlite.exec("COMMIT");
      return result;
    } catch (e) { sqlite.exec("ROLLBACK"); throw e; }
  },
};

const merchant = generateKeyPairSync("rsa", { modulusLength: 2048 });
const alipay = generateKeyPairSync("rsa", { modulusLength: 2048 });
const env = {
  DB, ALIPAY_ENABLED: "1", ALIPAY_SANDBOX: "1",
  ALIPAY_APP_ID: "2024001234567890", ALIPAY_SELLER_ID: "2088001234567890",
  ALIPAY_PRIVATE_KEY: merchant.privateKey.export({ type: "pkcs8", format: "pem" }),
  ALIPAY_PUBLIC_KEY: alipay.publicKey.export({ type: "spki", format: "pem" }),
  ALIPAY_PUBLIC_ORIGIN: "https://mianshi.example.test",
};
const base = "https://mianshi.cherrypick.cc";
const canonical = (params, notice = false) => Object.keys(params).sort()
  .filter(k => k !== "sign" && (!notice || k !== "sign_type") && params[k] !== "")
  .map(k => k + "=" + params[k]).join("&");
const gatewayOrders = new Map();
let queryCount = 0;
const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, options) => {
  assert.equal(url, "https://openapi-sandbox.dl.alipaydev.com/gateway.do");
  const params = Object.fromEntries(new URLSearchParams(options.body));
  assert.ok(verify("RSA-SHA256", Buffer.from(canonical(params)), merchant.publicKey, Buffer.from(params.sign, "base64")));
  assert.equal(params.method, "alipay.trade.query");
  const otn = JSON.parse(params.biz_content).out_trade_no;
  queryCount++;
  const body = gatewayOrders.get(otn) || { code: "40004", sub_code: "ACQ.TRADE_NOT_EXIST" };
  const raw = JSON.stringify(body, null, 2);
  const signature = sign("RSA-SHA256", Buffer.from(raw), alipay.privateKey).toString("base64");
  return new Response('{"alipay_trade_query_response":' + raw + ',"sign":' + JSON.stringify(signature) + '}');
};

async function main() {
  const { default: worker } = await import(pathToFileURL(path.resolve(__dirname, "../../coach-worker/src/worker.js")));
  const req = (route, body, config = env) => worker.fetch(new Request(base + route, body === undefined ? undefined : {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  }), config);
  const api = async (route, body, config) => {
    const response = await req(route, body, config);
    return [response.status, await response.json()];
  };
  const register = async (name, inv) => {
    const dev = "test-device-" + name;
    const [status, user] = await api("/api/yp/register", { email: name + "@example.test", pw: "test-secret", dev, inv });
    assert.equal(status, 200);
    return { tok: user.tok, dev, me: user.me };
  };
  const getMe = async user => (await api("/api/yp/me", user))[1].me;
  const start = async (user, plan) => {
    const [status, order] = await api("/api/yp/alipay/buy", { ...user, plan });
    assert.equal(status, 200, JSON.stringify(order));
    return order;
  };
  const notice = async (order, extra = {}, goodSignature = true) => {
    const p = { app_id: env.ALIPAY_APP_ID, seller_id: env.ALIPAY_SELLER_ID, out_trade_no: order.otn,
      trade_no: "202600000000" + order.otn.slice(-12), trade_status: "TRADE_SUCCESS",
      total_amount: "49.00", subject: "樱答 + & 中文", sign_type: "RSA2", ...extra };
    p.sign = goodSignature ? sign("RSA-SHA256", Buffer.from(canonical(p, true)), alipay.privateKey).toString("base64") : "invalid";
    const response = await worker.fetch(new Request(base + "/api/alipay/notify", {
      method: "POST", body: new URLSearchParams(p),
    }), env);
    return response.text();
  };

  const inviter = await register("inviter"), a = await register("buyer", inviter.me.inv), b = await register("other");
  assert.equal((await api("/api/yp/alipay/buy", { plan: "ap" }))[0], 401);
  assert.equal((await api("/api/yp/alipay/buy", { ...a, plan: "ap" }, { ...env, ALIPAY_ENABLED: "0" }))[0], 400);
  assert.match(await (await req("/app")).text(), /"alipay":true/);
  assert.match(await (await req("/app", undefined, { ...env, ALIPAY_ENABLED: "0" })).text(), /"alipay":false/);

  const first = await start(a, "ap");
  const link = new URL(first.url), params = Object.fromEntries(link.searchParams), biz = JSON.parse(params.biz_content);
  assert.equal(link.origin, "https://openapi-sandbox.dl.alipaydev.com");
  assert.equal(params.notify_url, "https://mianshi.example.test/api/alipay/notify");
  assert.equal(params.return_url, "https://mianshi.example.test/app?alipay_order=" + first.otn);
  assert.equal(biz.total_amount, "49.00");
  assert.equal(biz.product_code, "FAST_INSTANT_TRADE_PAY");
  assert.ok(verify("RSA-SHA256", Buffer.from(canonical(params)), merchant.publicKey, Buffer.from(params.sign, "base64")));
  assert.equal((await start(a, "ap")).otn, first.otn, "pending purchase is reused");
  assert.equal((await api("/api/yp/alipay/status", { ...b, otn: first.otn }))[0], 404);

  assert.equal(await notice(first, {}, false), "fail");
  assert.equal(await notice(first, { total_amount: "0.01" }), "fail");
  assert.equal(await notice(first, { seller_id: "2088000000000000" }), "fail");
  assert.equal(await notice(first, { app_id: "2024000000000000" }), "fail");
  assert.equal(await notice(first, { out_trade_no: "YP" + "0".repeat(32) }), "fail");
  assert.equal(await notice(first, { trade_status: "WAIT_BUYER_PAY" }), "success");
  assert.equal((await getMe(a)).ap.days, 0);
  const repeated = await Promise.all([notice(first), notice(first), notice(first)]);
  assert.deepEqual(repeated, ["success", "success", "success"]);
  assert.equal((await getMe(a)).ap.days, 44, "30 paid days + one 14-day first-purchase bonus");
  assert.equal((await getMe(inviter)).ap.days, 14);
  assert.equal((await getMe(inviter)).invCount, 1);
  assert.equal((await getMe(a)).job.days, 0);

  const renew = await start(a, "ap");
  assert.notEqual(renew.otn, first.otn);
  assert.equal(await notice(renew), "success");
  assert.equal((await getMe(a)).ap.days, 74);
  assert.equal((await getMe(inviter)).ap.days, 14);

  const dual = await start(b, "all");
  gatewayOrders.set(dual.otn, { code: "10000", trade_status: "TRADE_SUCCESS", total_amount: "69.00",
    out_trade_no: dual.otn, trade_no: "202600000000" + dual.otn.slice(-12), subject: 'pay { "quoted" }' });
  const [status, checked] = await api("/api/yp/alipay/status", { ...b, otn: dual.otn });
  assert.equal(status, 200);
  assert.equal(checked.status, "paid", "signed query compensates for missing webhook");
  assert.equal(checked.me.ap.days, 30);
  assert.equal(checked.me.job.days, 30);
  assert.equal(queryCount, 1);
  assert.equal(await notice(dual, { total_amount: "69.00" }), "success");
  assert.equal((await getMe(b)).ap.days, 30);

  const refund = await start(b, "job");
  assert.equal(await notice(refund, { gmt_refund: "2026-12-18 12:00:00", refund_fee: "49.00", out_biz_no: "refund1" }), "success");
  assert.equal(await notice(refund), "success");
  assert.equal((await getMe(b)).job.days, 30);

  const c = await register("redeem", inviter.me.inv);
  sqlite.prepare("INSERT INTO codes(code,kind,days,exp,cap,disabled) VALUES (?,?,?,?,?,?)")
    .run("APM-TESTCODE", "ypap30", 30, 0, 600, 0);
  const [redeemStatus, redeemed] = await api("/api/yp/redeem", { ...c, code: "APM-TESTCODE" });
  assert.equal(redeemStatus, 200, JSON.stringify(redeemed));
  assert.equal(redeemed.added.bonus, 14);
  assert.equal(redeemed.me.ap.days, 44);
  assert.equal((await getMe(inviter)).ap.days, 28);
  console.log("PASS: signed checkout, webhook verification, concurrent duplicates, renewal, signed query, refund notice, account isolation, legacy redemption");
}
main().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => { globalThis.fetch = originalFetch; sqlite.close(); });
