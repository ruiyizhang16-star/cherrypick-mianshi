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
const products = { ap: "DIRECT_AP", job: "DIRECT_JOB", all: "DIRECT_ALL", ys: "DIRECT_KOUYU" };
const ypProducts = { ap: "DIRECT_AP", job: "DIRECT_JOB", all: "DIRECT_ALL" };
const env = { DB, ALIPAY_ENABLED: "0", ALIPAY_APP_ID: "2024001234567890",
  ALIPAY_PRIVATE_KEY: merchant.privateKey.export({ type: "pkcs8", format: "pem" }),
  ALIPAY_PUBLIC_KEY: provider.publicKey.export({ type: "spki", format: "pem" }),
  NOWPAY_ENABLED: "1", NOWPAY_PRODUCTS: JSON.stringify(ypProducts), NOWPAY_KOUYU_PRODUCT: "DIRECT_KOUYU", GEMINI_API_KEY: "test" };
const now = Date.now(), DAY = 86400000;
const chinaDate = ms => new Date(ms + 8 * 3600000).toISOString().slice(0, 19).replace("T", " ");
const originalFetch = globalThis.fetch;
const actual = new Map(), requestLog = [];
let invalidSignature = false, badPrice = false;
const canonical = p => Object.keys(p).sort().filter(k => k !== "sign" && p[k] !== "").map(k => k + "=" + p[k]).join("&");
globalThis.fetch = async (url, options) => {
  if (url !== "https://openapi.alipay.com/gateway.do") return new Response("{}", { status: 500 });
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
    assert.match(biz.external_buyer_id, /^(U|YS)\d+$/);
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
  const ctx = { waitUntil() {}, passThroughOnException() {} };
  const call = async (host, route, body, config = env) => {
    const r = await worker.fetch(new Request("https://" + host + route, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), config, ctx);
    return [r.status, await r.json().catch(() => ({}))];
  };
  const ys = (action, body, config) => call("kouyu.cherrypick.cc", "/api/ys/" + action, body, config);
  const page = async config => (await worker.fetch(new Request("https://kouyu.cherrypick.cc/"), config, ctx)).text();

  // 没配商品 / 商品和樱答撞号：不显示月卡
  assert.match(await page({ ...env, NOWPAY_KOUYU_PRODUCT: "" }), /YS_BILLING=false/);
  assert.match(await page({ ...env, NOWPAY_KOUYU_PRODUCT: "DIRECT_AP" }), /YS_BILLING=false/);
  const html = await page(env);
  assert.match(html, /YS_BILLING=true/);
  assert.ok(html.includes('id="ys-manage"') && html.includes("登录 / 注册"), "header account button");
  assert.ok(html.includes("开通月卡 ¥49") && html.includes('id="ys-start-reg"'), "buy / login / register entries");
  assert.ok(html.indexOf('id="ys-membership"') < html.indexOf("<strong>具体身份</strong>"), "membership card before feature blurbs");
  assert.ok(!/店铺|自动发/.test(html), "no shop / auto delivery wording");
  assert.equal((await call("mianshi.cherrypick.cc", "/api/ys/offer", {}))[0], 404, "樱答 host does not serve /api/ys");

  // 樱说的找回密码邮件写樱说
  assert.ok(html.includes('id="ys-start-forgot"') && html.includes('id="ys-dev-box"') && html.includes('id="ys-pw-box"'));
  // 价格不是 49 / 月：不可购买
  badPrice = true;
  assert.equal((await ys("offer", {}))[1].available, false);
  badPrice = false;
  await new Promise(r => setTimeout(r, 10));
  // 缓存了失败结果 10 秒，跳过缓存：换一个 app id 键
  const env2 = { ...env };
  assert.equal((await ys("offer", {}, env2))[1].available, false, "failure cached briefly");

  // 绕过缓存：直接清掉模块缓存不行，用新 isolate 不现实；改用 Date.now 推进
  const realNow = Date.now; Date.now = () => realNow() + 20_000;
  try {
    assert.equal((await ys("offer", {}))[1].available, true);
    const dev = "test-device-ys1";
    const [rs, reg] = await ys("register", { email: "ys1@example.test", pw: "test-secret", dev });
    assert.equal(rs, 200, JSON.stringify(reg));
    assert.deepEqual(Object.keys(reg), ["tok"], "register only returns the session token");
    const u = { tok: reg.tok, dev }, uid = sqlite.prepare("SELECT id FROM yp_users WHERE email=?").get("ys1@example.test").id;
    assert.equal((await ys("status", { tok: reg.tok, dev: "wrong-device" }))[0], 401);
    const s103 = await ys("status", u); assert.equal(s103[1].status, "inactive", JSON.stringify(s103));

    // 未付款：免费试用 30 次，能进练习页
    const practice = b => call("kouyu.cherrypick.cc", "/api/login", b);
    const st0 = (await ys("status", u))[1];
    assert.deepEqual(st0.free, { cap: 30, left: 30, why: "" });
    const [ts, tr] = await practice({ tok: reg.tok, device: dev });
    assert.equal(ts, 200, JSON.stringify(tr));
    assert.equal(tr.kind, "trial"); assert.equal(tr.left, 30); assert.ok(tr.scenarios.length > 0, "can browse scenarios");
    sqlite.prepare("INSERT INTO usage (code, month, turns) VALUES (?, ?, 30)").run("ys:user:" + uid, new Date().toISOString().slice(0, 7));
    const usedUp = await call("kouyu.cherrypick.cc", "/api/chat", { tok: reg.tok, device: dev, scenario: "x", history: [] });
    assert.equal(usedUp[0], 402, JSON.stringify(usedUp)); assert.match(usedUp[1].error, /免费试用次数用完/);
    assert.equal((await practice({ tok: reg.tok, device: dev }))[1].left, 0, "still can enter to browse");
    sqlite.prepare("DELETE FROM usage WHERE code=?").run("ys:user:" + uid);
    // 同一台设备的第二个账号不给试用
    const [, regB] = await ys("register", { email: "ys-b@example.test", pw: "test-secret", dev });
    const stB = (await ys("status", { tok: regB.tok, dev }))[1];
    assert.equal(stB.free.left, 0); assert.match(stB.free.why, /这台设备/);
    const pb = (await practice({ tok: regB.tok, device: dev }))[1];
    assert.equal(pb.kind, "trial"); assert.equal(pb.left, 0);
    // 同一网络 30 天最多 3 个账号试用（测试里没有 IP，全部算同一网络）
    for (const n of ["c", "d"]) {
      const [, r] = await ys("register", { email: "ys-" + n + "@example.test", pw: "test-secret", dev: "test-device-" + n });
      assert.equal((await practice({ tok: r.tok, device: "test-device-" + n }))[1].left, 30, n);
    }
    const [, rE] = await ys("register", { email: "ys-e@example.test", pw: "test-secret", dev: "test-device-e" });
    assert.match((await ys("status", { tok: rE.tok, dev: "test-device-e" }))[1].free.why, /网络/);
    // 找回密码：邮件写樱说，验证码能重设密码
    const mails = [], envMail = { ...env, EMAIL: { send: async m => mails.push(m) } };
    assert.equal((await ys("forgot", { email: "ys-c@example.test" }, envMail))[0], 200);
    assert.equal(mails.length, 1); assert.match(mails[0].subject, /^樱说验证码 \d{6}$/); assert.match(mails[0].from, /^樱说 </);
    const rc = mails[0].subject.slice(-6);
    const [rsS, rsB] = await ys("reset", { email: "ys-c@example.test", code: rc, pw: "reset-secret", dev: "test-device-c" }, envMail);
    assert.equal(rsS, 200, JSON.stringify(rsB)); assert.ok(rsB.tok);
    assert.equal((await ys("login", { email: "ys-c@example.test", pw: "reset-secret", dev: "test-device-c" }))[0], 200);
    // 已注册的邮箱点「注册并登录」：密码对直接登录，不对就拦下
    const [r1s, r1] = await ys("register", { email: "ys-c@example.test", pw: "reset-secret", dev: "test-device-c" });
    assert.equal(r1s, 200, JSON.stringify(r1)); assert.ok(r1.tok);
    const [r2s, r2] = await ys("register", { email: "ys-c@example.test", pw: "wrong-secret", dev: "test-device-c" });
    assert.equal(r2s, 400); assert.match(r2.error, /已经注册过了，但密码不对/);
    const ydReg = await call("mianshi.cherrypick.cc", "/api/yp/register", { email: "ys-c@example.test", pw: "reset-secret", dev: "test-device-c" });
    assert.equal(ydReg[0], 200, "樱答 too"); assert.ok(ydReg[1].tok && ydReg[1].me);
    // 个人中心：设备列表和改密码
    const me = (await ys("me", u))[1];
    assert.equal(me.devices.length, 1); assert.equal(me.here, dev.slice(0, 10));
    assert.equal((await ys("password", { ...u, old: "wrong", pw: "new-secret" }))[0], 400);
    assert.equal((await ys("password", { ...u, old: "test-secret", pw: "new-secret" }))[0], 200);
    assert.equal((await ys("login", { email: "ys1@example.test", pw: "new-secret", dev }))[0], 200);

    const [bs, bought] = await ys("buy", { ...u, external_buyer_id: "U1", out_product_id: "forged" });
    assert.equal(bs, 200, JSON.stringify(bought));
    assert.match(bought.url, /^alipays:/);
    assert.equal(requestLog.at(-1).biz.external_buyer_id, "YS" + uid);
    assert.equal(requestLog.at(-1).biz.out_product_id, "DIRECT_KOUYU");
    assert.equal(requestLog.at(-1).biz.callback_url, "https://kouyu.cherrypick.cc/?nowpay=1");

    invalidSignature = true;
    actual.set("YS" + uid + ":ys", "ALLOW");
    Date.now = () => realNow() + 30_000;
    const bad = await ys("status", u); assert.notEqual(bad[1].status, "paid", "bad signature never unlocks: " + JSON.stringify(bad));
    assert.notEqual(sqlite.prepare("SELECT decision FROM ys_nowpay WHERE uid=?").get(uid).decision, "ALLOW");
    invalidSignature = false;
    Date.now = () => realNow() + 40_000;
    const paid = (await ys("status", u))[1];
    assert.equal(paid.status, "paid", JSON.stringify(paid));

    const [ps, pr] = await practice({ tok: reg.tok, device: dev });
    assert.equal(ps, 200, JSON.stringify(pr));
    assert.equal(pr.kind, "member");
    // 兑换码不能冒充月卡账号
    assert.notEqual((await practice({ code: "ys:user:" + uid, device: dev }))[0], 200);

    // 支付宝暂时不可用：10 分钟内核对过的照常练，超过就停
    invalidSignature = true;
    Date.now = () => realNow() + 40_000 + 5 * 60_000;
    assert.equal((await practice({ tok: reg.tok, device: dev }))[0], 200, "grace period");
    Date.now = () => realNow() + 40_000 + 11 * 60_000;
    assert.equal((await practice({ tok: reg.tok, device: dev }))[1].kind, "trial", "grace expired: falls back to trial");
    invalidSignature = false;

    // 撤销
    actual.set("YS" + uid + ":ys", "DENY");
    Date.now = () => realNow() + 40_000 + 12 * 60_000;
    assert.equal((await ys("status", u))[1].status, "denied");
    assert.equal((await practice({ tok: reg.tok, device: dev }))[1].kind, "trial");

    // 别人的账号看不到这个月卡
    const [, reg2] = await ys("register", { email: "ys2@example.test", pw: "test-secret", dev: "test-device-ys2" });
    assert.equal((await ys("status", { tok: reg2.tok, dev: "test-device-ys2" }))[1].status, "inactive");

    assert.equal((await ys("logout", u))[0], 200);
    assert.equal((await ys("status", u))[0], 401);

    const info = await (await worker.fetch(new Request("https://kouyu.cherrypick.cc/api/info"), env, ctx)).json();
    assert.match(info.buy, /主页「服务」/);
    assert.ok(!/店铺|自动发/.test(info.buy));
  } finally { Date.now = realNow; }
  console.log("PASS: 樱说月卡 product binding, ¥49 monthly check, account/device isolation, signature check, grace period, revocation, logout, entries & wording");
}
main().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => { globalThis.fetch = originalFetch; sqlite.close(); });
