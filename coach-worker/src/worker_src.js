// 樱说（口语）+ 樱答（面试） — Cloudflare Worker（单文件，粘贴到 Cloudflare 网页编辑器即可）
// 需要：D1 数据库绑定名 DB；密钥 ADMIN_PASSWORD，以及 GEMINI_API_KEY（免费额度）或 OPENAI_API_KEY 二选一；可选 AI_MODEL 指定模型
// 语音识别和朗读在学员浏览器里免费完成，服务器只调用便宜的文字模型。

const APP_HTML = __APP_HTML__;
const ADMIN_HTML = __ADMIN_HTML__;
const IV_ADMIN_HTML = __IV_ADMIN_HTML__;
const IV_HTML = __IV_HTML__; // 面试冲刺站（mianshi.cherrypick.cc）独立页面
const isIV = (url) => /^(mianshi|yingpin|yingda)[.-]/.test(url.hostname); // 面试站 = 樱答（含预览地址 mianshi-xxx.workers.dev）
const YP_CSS = __YP_CSS__;
const YP_APP_HTML = __YP_APP_HTML__;
const BUILTIN = __SCENARIOS__;
const ICONS = {"180": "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", "192": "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", "512": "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"};
// 品牌标志（12-16 定稿「答」/「说」字印章），由 build.py 从 src/brand/ 打包。ICONS 是旧的图标，已不再使用。
// __BRAND__
const MANIFEST = {name:"樱说 · Cherry Pick",short_name:"樱说",start_url:"/",display:"minimal-ui",background_color:"#121419",theme_color:"#121419",lang:"zh-CN",icons:[{src:"/icon-192.png",sizes:"192x192",type:"image/png"},{src:"/icon-512.png",sizes:"512x512",type:"image/png",purpose:"any maskable"}]};

const MODEL = "gpt-4.1-mini";  // 想反馈更准可改 gpt-4.1（贵约 5 倍）
const DEFAULT_CAP = 600;       // 每个兑换码每月 AI 调用次数上限
const MAX_DEVICES = 3;         // 一个兑换码最多绑定几台设备（手机+电脑+平板）
const MAX_ONLINE = 2;          // 同一时间最多几台设备在用
const ONLINE_MS = 10 * 60 * 1000; // 10 分钟内有操作算「在用」
const REVIEW_GAPS = [1, 3, 7, 21];
// __IV_SERVER__
// __PRES_SERVER__
// __SEO_SERVER__
// __YP_BANK__
// __YP_PROGS__
// __YP_SERVER__
const DEFAULT_COHORT = { name: "第 1 期内测", seats: 30, buy: "小红书搜「Cherry Pick」，在主页「服务」里购买，付款后会私信发你兑换码" };

const LEVELS = {
  A2: "Use simple, short sentences and common words. Be very patient.",
  B2: "Use natural, everyday native-speaker English at a normal pace.",
  C1: "Speak naturally with idioms, ask harder follow-up questions, occasionally interrupt like a real person.",
};

const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8" } });
const err = (m, s = 400) => json({ error: m }, s);
const month = () => new Date().toISOString().slice(0, 7);
const day = (t) => new Date(t + 8 * 3600e3).toISOString().slice(0, 10); // 北京时间的日期
const DAY = 864e5;
const s = (v, n = 600) => String(v ?? "").slice(0, n);

let ready = false;
async function init(env) {
  if (ready) return;
  if (!env.DB) throw new Error("还没绑定 D1 数据库（变量名要叫 DB）");
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS codes (code TEXT PRIMARY KEY, kind TEXT, exp INTEGER, cap INTEGER, note TEXT, disabled INTEGER DEFAULT 0, devices TEXT DEFAULT '[]', created INTEGER)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS usage (code TEXT, month TEXT, turns INTEGER, PRIMARY KEY (code, month))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS sessions (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT, at INTEGER, data TEXT)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS s_code ON sessions (code, at)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS mistakes (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT, sid TEXT, created INTEGER, scenario TEXT, said TEXT, better TEXT, hint_zh TEXT, meaning_zh TEXT, box INTEGER DEFAULT 0, due INTEGER, done INTEGER DEFAULT 0)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS m_code ON mistakes (code, due)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT)"),
  ]);
  try { await env.DB.prepare("ALTER TABLE codes ADD COLUMN days INTEGER").run(); } catch (e) {}
  try { await env.DB.prepare("ALTER TABLE codes ADD COLUMN seen TEXT").run(); } catch (e) {} // 每台设备最后一次使用时间
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS iv_jobs (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT, at INTEGER, del INTEGER DEFAULT 0, data TEXT)").run();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS iv_runs (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT, sc TEXT, round INTEGER, score INTEGER, at INTEGER, data TEXT)").run();
  ready = true;
}
async function getSetting(env, k, d) {
  const r = await env.DB.prepare("SELECT v FROM settings WHERE k=?").bind(k).first();
  return r ? JSON.parse(r.v) : d;
}
const putSetting = (env, k, v) => env.DB.prepare("INSERT INTO settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(k, JSON.stringify(v)).run();
async function scenarios(env) {
  const extra = await getSetting(env, "extra", []);
  return [...extra.map((x) => ({ ...x, isNew: true })), ...BUILTIN];
}
async function seatInfo(env) {
  const c = { ...DEFAULT_COHORT, ...(await getSetting(env, "cohort", {})) };
  const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM codes WHERE kind='member' AND disabled=0 AND exp>?").bind(Date.now()).first();
  return { name: c.name, seats: c.seats, taken: r.n, left: Math.max(0, c.seats - r.n), buy: c.buy };
}

// 粘贴兑换码时常带空格、换行、全角字符或中文破折号，这里统一清理
function normCode(x) {
  return s(x, 200).normalize("NFKC").replace(/[\s\u200b-\u200d\ufeff]/g, "").replace(/[\u2010-\u2015\u2212\u30fc\uff0d]/g, "-").toUpperCase().slice(0, 30);
}
async function checkCode(env, code, device, bind = false) {
  if (!/^[A-Z0-9-]{6,20}$/.test(code || "")) throw new Error("兑换码格式不对，应该像 LX-ABCD1234 这样，只含字母、数字和短横线");
  const rec = await env.DB.prepare("SELECT * FROM codes WHERE code=?").bind(code).first();
  if (!rec) throw new Error("没有找到这个兑换码，请检查是否完整复制（例如 LX-ABCD1234）");
  if (rec.disabled) throw new Error("这个兑换码已停用，请联系卖家");
  if (!rec.exp) { rec.exp = Date.now() + (rec.days || 31) * DAY; await env.DB.prepare("UPDATE codes SET exp=? WHERE code=?").bind(rec.exp, code).run(); } // 店铺卡密：首次使用才开始计时
  if (Date.now() > rec.exp) throw new Error(rec.kind === "aptrial" ? "申请面试体验已结束，想继续练可以购买申请面试冲刺卡（29.9 元 / 14 天）" : rec.kind === "apply" ? "申请面试冲刺卡的 14 天已结束，祝面试顺利、早日拿到 offer！" : rec.kind === "ivtrial" ? "面试冲刺体验已结束，想继续练可以购买冲刺卡（14 天）或春招季卡（90 天）" : rec.kind === "trial" ? "试用已结束，喜欢的话可以加入正式会员" : rec.kind === "interview" ? "面试冲刺卡的 14 天已结束，祝面试顺利！想继续练可以买春招季卡（90 天）" : rec.kind === "ivseason" ? "春招季卡已到期，祝求职顺利！" : "会员已到期，续费后可继续使用");
  const devs = JSON.parse(rec.devices || "[]");
  // 同时在线：10 分钟内用过的其他设备算在用，最多 MAX_ONLINE 台
  let seen = {}; try { seen = JSON.parse(rec.seen || "{}") || {}; } catch (e) {}
  const nowT = Date.now(), others = Object.entries(seen).filter(([d, t]) => d !== device && devs.includes(d) && nowT - t < ONLINE_MS);
  if (others.length >= MAX_ONLINE) throw new Error("这个兑换码现在已经有 " + MAX_ONLINE + " 台设备在用了（同一时间最多 " + MAX_ONLINE + " 台）。请先在其中一台上停一会儿，10 分钟没有操作就会自动让出位置。");
  if (!devices_ok(devs, device)) {
    if (!bind || devs.length >= MAX_DEVICES) throw new Error("这个兑换码已经在 " + MAX_DEVICES + " 个浏览器上登录过了（每个浏览器算一台设备，比如同一部手机的 Safari 和微信里打开就算两台）。请回到之前用过的浏览器，或者联系卖家解绑。");
    devs.push(device);
    await env.DB.prepare("UPDATE codes SET devices=? WHERE code=?").bind(JSON.stringify(devs), code).run();
  }
  if (!seen[device] || nowT - seen[device] > 60000) {
    for (const d of Object.keys(seen)) if (!devs.includes(d)) delete seen[d];
    seen[device] = nowT;
    await env.DB.prepare("UPDATE codes SET seen=? WHERE code=?").bind(JSON.stringify(seen), code).run();
  }
  const u = await env.DB.prepare("SELECT turns FROM usage WHERE code=? AND month=?").bind(code, month()).first();
  const used = u ? u.turns : 0;
  const cap = rec.cap || DEFAULT_CAP;
  return { kind: rec.kind, used, cap, left: Math.max(0, cap - used), expires: day(rec.exp) };
}
function devices_ok(devs, device) {
  return typeof device === "string" && device.length >= 8 && devs.includes(device);
}
const addTurn = (env, code) => env.DB.prepare("INSERT INTO usage (code, month, turns) VALUES (?, ?, 1) ON CONFLICT(code, month) DO UPDATE SET turns = turns + 1").bind(code, month()).run();

function parseAI(txt) {
  txt = (txt || "{}").replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
  try { return JSON.parse(txt); } catch {}
  const a = txt.indexOf("{"), b = txt.lastIndexOf("}");
  if (a >= 0 && b > a) txt = txt.slice(a, b + 1);
  // 修掉模型偶尔写出的非法转义，比如 \u 后面不是 4 位十六进制、\' 之类
  txt = txt.replace(/\\u(?![0-9a-fA-F]{4})/g, "").replace(/\\([^"\\\/bfnrtu])/g, "$1");
  return JSON.parse(txt);
}
async function ai(env, messages, temp = 0.7, mdl, raw) {
  // raw：要纯文本（逐行格式），不用 JSON 模式——JSON 模式下模型常把中文写成 \\u 转义并写错，出现错字
  // mdl：面试打分用更强的模型（中文更稳）；额度用完或不可用时自动退回默认模型
  if (mdl && env.GEMINI_API_KEY && !env.AI_MODEL) {
    try { return await ai1(env, messages, temp, mdl, raw); }
    catch (e) {} // 超时/报错都退回默认（JSON 模式）调用
  }
  try { return await ai1(env, messages, temp, undefined, raw); }
  catch (e) { if (!(e instanceof SyntaxError) && !e.retry) throw e; await new Promise((r) => setTimeout(r, 1200)); }
  try { return await ai1(env, messages, 0.3, undefined, raw); }
  catch (e) { if (e instanceof SyntaxError) throw new Error("AI 这次回答格式乱了，请再说一次"); throw e; }
}
async function ai1(env, messages, temperature, mdl, raw) {
  // 有 GEMINI_API_KEY 就用 Google Gemini（有免费额度）；否则用 OpenAI
  const gem = !!env.GEMINI_API_KEY;
  const key = gem ? env.GEMINI_API_KEY : env.OPENAI_API_KEY;
  if (!key) throw new Error("还没设置 GEMINI_API_KEY 或 OPENAI_API_KEY");
  const url = gem ? "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions" : "https://api.openai.com/v1/chat/completions";
  const model = mdl || env.AI_MODEL || (gem ? "gemini-flash-lite-latest" : MODEL);
  const r = await fetch(url, {
    method: "POST",
    headers: { authorization: "Bearer " + key, "content-type": "application/json" },
    body: JSON.stringify({ model, messages, temperature, ...(raw ? {} : { response_format: { type: "json_object" } }) }),
    ...(mdl ? { signal: AbortSignal.timeout(15000) } : {}),
  });
  if (r.status === 429) { const e = new Error("今天大家练得太多，AI 免费额度暂时用完了，过一会儿或明天再来"); e.status = 429; throw e; }
  if (!r.ok) { const e = new Error("AI 服务暂时出错（" + r.status + "），稍后再试"); e.retry = r.status >= 500; e.status = r.status; throw e; }
  const j = await r.json();
  const out = raw ? { text: String(j.choices?.[0]?.message?.content || "") } : parseAI(j.choices?.[0]?.message?.content);
  if (out && typeof out === "object") Object.defineProperty(out, "_m", { value: model });
  return out;
}

function turnPrompt(sc, level, coach) {
  return `You are an English speaking-practice partner AND a coach for a Chinese international student studying abroad. Your partner lines are read aloud by text-to-speech.
ROLE-PLAY ROLE: ${sc.role}
SETTING: ${sc.setting}
STUDENT'S GOAL (given to them in Chinese): ${sc.task}
HOW TO PLAY: ${sc.behaviour}
LEVEL: ${level}. ${LEVELS[level] || LEVELS.B2}

For the student's LAST line, return JSON:
{"mistakes":[{"quote":string,"hint_zh":string}], "better":string, "meaning_zh":string, "reply":string, "tip":string, "done":boolean}

COACH RULES (${coach ? "ON" : "OFF: always return mistakes as []"}):
- "mistakes": at most 3 real problems in the last line: grammar that matters, wrong or Chinglish word choice, or wording that is unnatural, too blunt or impolite for this situation. ${level === "A2" ? "At this level only flag errors that confuse meaning or are very basic." : ""}
- Ignore punctuation, capitalisation, filler words and obvious speech-recognition glitches. If the line is already natural, return [].
- "quote": the exact words from the student's line. "hint_zh": a short hint in simple Chinese that points to the problem WITHOUT giving the corrected words (e.g. "这里动词时态不对，事情已经发生了" or "这样说有点太直接，试试更委婉的开头").
- "better": the whole last line rewritten naturally (kept secret until the student retries). "meaning_zh": what the student meant, in Chinese.
PARTNER RULES:
- "reply": stay in character, 1-3 short spoken sentences, no lists/markdown/emoji/stage directions; usually end with a question so the student keeps talking. Never correct grammar inside "reply".
- If the student used Chinese or says they are stuck: mistakes [], and "tip" (Chinese) shows how to say it in English with one example. Otherwise "tip" is "".
- If the line is unclear, react like a real person ("Sorry, do you mean...?").
- When the goal is fully achieved, wrap up naturally and set "done" true.`;
}
const transcript = (h) => h.map((m) => (m.role === "assistant" ? "PARTNER: " : "STUDENT: ") + m.content).join("\n");
const cleanHist = (h) => (Array.isArray(h) ? h : []).slice(-30).map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: s(m.content, 800) }));

async function saveMistake(env, code, sid, sc, m) {
  if (!m.said || !m.better) return null;
  const r = await env.DB.prepare("INSERT INTO mistakes (code, sid, created, scenario, said, better, hint_zh, meaning_zh, due) VALUES (?,?,?,?,?,?,?,?,?) RETURNING id")
    .bind(code, s(sid, 40), Date.now(), sc.title, s(m.said), s(m.better), s(m.hint_zh, 300), s(m.meaning_zh, 300), Date.now() + DAY - 3600e3).first();
  return r.id;
}

// 录音转文字（口语站）：国内手机浏览器常常用不了网页语音识别，改成录音后交给 Gemini 转写。不扣次数
// 录音转文字（口语站 /api/stt 与面试站 /api/iv/stt 共用）。返回 {ok, text, last}
async function transcribe(env, audio, mimeIn) {
  let mime = String(mimeIn || "audio/webm").split(";")[0].toLowerCase();
  if (/mp4|m4a|aac/.test(mime)) mime = "audio/aac";
  else if (!/^audio\/(webm|ogg|wav|mpeg|mp3|opus|flac)$/.test(mime)) mime = "audio/webm";
  const body = JSON.stringify({
    contents: [{ role: "user", parts: [
      { inline_data: { mime_type: mime, data: audio } },
      { text: "Transcribe the speech in this audio clip, word for word, in English. The speaker is a non-native English speaker. Keep filler words (um, uh, like, you know) and repetitions; do not fix grammar. If they said a few words in Chinese, write them in pinyin. Only write words you can actually hear. Never guess, complete or invent content. If the clip is silent, only noise, or unintelligible, output exactly: [silence]. Output only the transcript." },
    ] }],
    generationConfig: { temperature: 0 },
  });
  // 依次试几个模型；503/超时（Gemini 免费档高峰常见）稍等再试；都不行再用 Workers AI 的 Whisper（有 AI 绑定时）
  let text = "", last = 0, ok = false;
  const tries = env.GEMINI_API_KEY ? [[IV_MODEL, 0], ["gemini-flash-lite-latest", 0], [IV_MODEL, 1200], ["gemini-flash-latest", 0], ["gemini-flash-lite-latest", 2500]] : [];
  const t0 = Date.now();
  for (const [m, wait] of tries) {
    if (Date.now() - t0 > 40000) break;
    if (wait) await new Promise((res) => setTimeout(res, wait));
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
        method: "POST", headers: { "x-goog-api-key": env.GEMINI_API_KEY, "content-type": "application/json" }, body, signal: AbortSignal.timeout(15000),
      });
      last = r.status;
      if (!r.ok) { console.log("stt", m, r.status); if (r.status === 400 || r.status === 413) break; continue; }
      const j = await r.json();
      text = (j.candidates?.[0]?.content?.parts || []).map((x) => x.text || "").join("").trim();
      ok = true;
      break;
    } catch (e) { console.log("stt", m, String((e && e.name) || e)); last = last || 1; }
  }
  if (!ok && env.AI) {
    try {
      const out = await env.AI.run("@cf/openai/whisper-large-v3-turbo", { audio, language: "en" });
      if (out) { text = String(out.text || "").trim() || "[silence]"; ok = true; last = 200; }
    } catch (e) { console.log("stt whisper", String((e && e.message) || e)); }
  }
  if (/^\[silence\]$/i.test(text)) text = "";
  return { ok, text, last };
}

async function sttRoute(env, p) {
  const audio = String(p.audio || "");
  if (!audio) return err("没有录到声音");
  if (audio.length > 6e6) return err("录音太长了，请控制在 2 分钟内");
  const r = await transcribe(env, audio, p.mime);
  if (r.ok) return json({ text: r.text });
  if (r.last === 429) return err("今天大家练得太多，AI 免费额度暂时用完了，可以先打字，或用输入法的语音键", 503);
  return err("转文字服务这会儿很忙（" + r.last + "），录音还在，再点一次提交就行；也可以打字", 503);
}

async function handleApi(req, env, path, iv) {
  const p = await req.json();
  let code = normCode(p.code), q;
  const now = Date.now();
  if (iv) { // 樱答会员码和已兑换到账号的码，不能在旧版页面直接登录
    await ypInit(env);
    const pk = await env.DB.prepare("SELECT kind, used_by FROM codes WHERE code=?").bind(code).first();
    if (pk && (pk.used_by || /^yp/.test(pk.kind))) return err(pk.used_by ? "这个兑换码已经兑换到樱答账号里了：请打开 mianshi.cherrypick.cc/app 用邮箱登录" : "这是樱答会员兑换码：请打开 mianshi.cherrypick.cc/app 注册登录后，在「我的」里兑换");
  }
  if (!iv && p.tok) {
    const paid = await ysPractice(env, req, p, now);
    if (paid instanceof Response) return paid;
    ({ code, q } = paid);
  } else {
    q = await checkCode(env, code, s(p.device, 64), path === "/api/login");
  }
  // 两个网站的码分开用
  if (iv && !IV_KINDS.includes(q.kind)) return err(p.lang === "en" ? "This is a Speaking Coach code. Use it at kouyu.cherrypick.cc. Interview codes start with IV-, IVS-, IVT-, AP- or APT-." : "这是樱说（口语站）的兑换码，请到 kouyu.cherrypick.cc 使用。面试站的码以 IV- / IVS- / IVT- / AP- / APT- 开头");
  if (!iv && IV_KINDS.includes(q.kind)) return err("这是面试冲刺包的兑换码，请到 mianshi.cherrypick.cc 使用");
  if (iv) return await handleIV(env, path, p, code, q, now);

  if (path === "/api/login") {
    const due = await env.DB.prepare("SELECT COUNT(*) AS n FROM mistakes WHERE code=? AND done=0 AND due<=?").bind(code, now).first();
    return json({ ok: true, kind: q.kind, scenarios: await scenarios(env), left: q.left, cap: q.cap, why: q.why || "", expires: q.expires, due: due.n });
  }

  if (path === "/api/progress") {
    const rows = (await env.DB.prepare("SELECT data FROM sessions WHERE code=? ORDER BY at DESC LIMIT 100").bind(code).all()).results;
    const sessions = rows.map((r) => JSON.parse(r.data));
    const days = new Set(sessions.map((x) => day(x.at)));
    let n = 0, t = now;
    if (!days.has(day(t))) t -= DAY;
    while (days.has(day(t))) { n++; t -= DAY; }
    const mk = await env.DB.prepare("SELECT COUNT(*) AS total, SUM(done) AS mastered FROM mistakes WHERE code=?").bind(code).first();
    const book = (await env.DB.prepare("SELECT said, better, hint_zh, scenario, box, done FROM mistakes WHERE code=? ORDER BY created DESC LIMIT 60").bind(code).all()).results;
    return json({ sessions, streak: n, total: mk.total || 0, mastered: mk.mastered || 0, book });
  }

  if (q.left <= 0) return err(q.trial ? (q.why ? q.why + "。" : "本月的免费试用次数用完了。") + "开通樱说月卡（¥49 / 月）或输入兑换码，就能继续练" : "本月次数已用完，下个月 1 号自动恢复", q.trial ? 402 : 400);
  if (path === "/api/stt") return await sttRoute(env, p);
  if (path.startsWith("/api/pres/")) return await handlePres(env, path, p, code, q);
  if (path === "/api/slang") return await slangCheck(env, p, code);

  // 复习 / 小测
  if (path === "/api/quiz") {
    const rows = p.sid
      ? (await env.DB.prepare("SELECT id, meaning_zh, hint_zh, scenario FROM mistakes WHERE code=? AND sid=? ORDER BY id DESC LIMIT 3").bind(code, s(p.sid, 40)).all()).results
      : (await env.DB.prepare("SELECT id, meaning_zh, hint_zh, scenario FROM mistakes WHERE code=? AND done=0 AND due<=? ORDER BY due LIMIT 5").bind(code, now).all()).results;
    return json({ items: rows });
  }
  if (path === "/api/answer") {
    const m = await env.DB.prepare("SELECT * FROM mistakes WHERE id=? AND code=?").bind(+p.id || 0, code).first();
    if (!m) return err("题目不存在");
    const said = s(p.text).trim();
    let r = { correct: false, comment_zh: "跳过了，看看参考说法，下次再来。" };
    if (said) {
      r = await ai(env, [{ role: "user", content:
`A Chinese student is reviewing an English mistake by speaking (speech-recognition text, ignore punctuation/case/small glitches).
They need to express: "${m.meaning_zh}"
Their original mistake was: "${m.said}"
A good version: "${m.better}"
What they said now: "${said}"
Be strict, like a real teacher. Check two things separately:
1. meaning_ok: does what they said actually express the required meaning (same idea as the good version)? An unrelated or different sentence is false, even if it is good English.
2. fixed: is the specific problem from the original mistake now fixed, with no new grammar error?
It does NOT need to match the good version word for word; any natural, correct way that passes both checks is fine.
JSON {"meaning_ok": boolean, "fixed": boolean, "comment_zh": "one short sentence in Chinese; if correct, encourage; if not, say what is still off (meaning or grammar) without giving the full answer"}` }]);
      r.correct = r.meaning_ok === true && r.fixed === true;
      await addTurn(env, code);
    }
    if (p.mode === "review") {
      if (r.correct) {
        const box = m.box + 1;
        const done = box >= REVIEW_GAPS.length ? 1 : 0;
        await env.DB.prepare("UPDATE mistakes SET box=?, done=?, due=? WHERE id=?").bind(box, done, now + (REVIEW_GAPS[Math.min(box, REVIEW_GAPS.length - 1)]) * DAY - 3600e3, m.id).run();
        r.next = done ? "已掌握" : `${REVIEW_GAPS[box]} 天后再考`;
      } else {
        await env.DB.prepare("UPDATE mistakes SET box=0, due=? WHERE id=?").bind(now + DAY - 3600e3, m.id).run();
        r.next = "明天再考";
      }
    }
    return json({ correct: !!r.correct, comment_zh: s(r.comment_zh, 300), better: m.better, next: r.next || "" });
  }

  const all = await scenarios(env);
  const sc = all.find((x) => x.id === p.scenario);
  if (!sc) return err("场景不存在");
  const level = LEVELS[p.level] ? p.level : "B2";
  const hist = cleanHist(p.history);

  if (path === "/api/turn") {
    const said = s(p.text).trim();
    if (!said) return err("说点什么吧");
    hist.push({ role: "user", content: said });
    const r = await ai(env, [{ role: "system", content: turnPrompt(sc, level, p.coach !== false) }, ...hist]);
    await addTurn(env, code);
    const mistakes = (Array.isArray(r.mistakes) ? r.mistakes : []).slice(0, 3).map((m) => ({ quote: s(m.quote, 200), hint_zh: s(m.hint_zh, 200) })).filter((m) => m.quote && m.hint_zh);
    return json({
      reply: s(r.reply || "Sorry, could you say that again?"), tip: s(r.tip, 400), done: !!r.done,
      mistakes, better: mistakes.length ? s(r.better) : "", meaning_zh: s(r.meaning_zh, 300), left: q.left - 1,
    });
  }

  // 「我先说，它后改」：学员重说一遍后检查
  if (path === "/api/retry") {
    const original = s(p.original), better = s(p.better), retry = s(p.text).trim();
    const hints = (Array.isArray(p.mistakes) ? p.mistakes : []).map((m) => `"${s(m.quote, 200)}": ${s(m.hint_zh, 200)}`).join("\n");
    let r = { fixed: false, comment_zh: "没关系，看一眼参考说法，明天会考你这句。" };
    if (retry) {
      r = await ai(env, [{ role: "user", content:
`A Chinese student said: "${original}"
Problems flagged (with Chinese hints):\n${hints}
They tried again (speech-recognition text, ignore punctuation/case/small glitches): "${retry}"
Did they fix the flagged problems with natural, correct English? Wording may differ from "${better}".
JSON {"fixed": boolean, "comment_zh": "one short sentence in Chinese: praise what they fixed, or say which problem is still there"}` }]);
      await addTurn(env, code);
    }
    const hint_zh = (Array.isArray(p.mistakes) ? p.mistakes : []).map((m) => s(m.hint_zh, 120)).join("；");
    await saveMistake(env, code, p.sid, sc, { said: original, better, hint_zh, meaning_zh: s(p.meaning_zh, 300) });
    return json({ fixed: !!r.fixed, comment_zh: s(r.comment_zh, 300), better });
  }

  if (path === "/api/help") {
    const r = await ai(env, [{ role: "user", content:
      `A Chinese international student (level ${level}) is stuck in this English role-play.\nGOAL: ${sc.task}\nCONVERSATION:\n${transcript(hist)}\n\nGive 2 different natural things the student could say next, each with a short Chinese note on when to use it. JSON {"options":[{"en":string,"zh":string}]}` }]);
    await addTurn(env, code);
    return json({ options: (r.options || []).slice(0, 3) });
  }

  if (path === "/api/feedback") {
    const r = await ai(env, [{ role: "user", content:
`You are an expert English speaking coach for Chinese international students. Evaluate the STUDENT lines only.
SCENARIO: ${sc.title} — ${sc.setting}
GOAL (Chinese): ${sc.task}
TARGET LEVEL: ${level}
TRANSCRIPT (student lines come from speech recognition: ignore punctuation, capitalisation and obvious recognition glitches):
${transcript(hist)}

Return JSON:
{"scores":{"fluency":0-100,"grammar":0-100,"vocabulary":0-100,"appropriateness":0-100,"goal":0-100},
 "summary_zh":"2-3 Chinese sentences: what went well and the single most important thing to improve",
 "corrections":[{"said":"exact student phrase","better":"more natural version","why_zh":"short Chinese reason","meaning_zh":"what the student meant, in Chinese"}],
 "phrases":[{"en":"useful phrase for this scenario","zh":"中文意思"}],
 "next_zh":"one concrete challenge for next time, in Chinese"}
Give 3-5 corrections, prioritising errors that change meaning or sound rude/unnatural; if none, upgrade plain phrases. Give 4 phrases. "appropriateness" = tone/politeness/register. "goal" = how much of the goal was achieved. Be honest, not inflated.` }]);
    await addTurn(env, code);
    const corrections = (r.corrections || []).slice(0, 5);
    // 本次纠错不足 3 条时，用报告里的纠错补足，保证结束能出 3 道题、明天能复习
    const have = await env.DB.prepare("SELECT COUNT(*) AS n FROM mistakes WHERE code=? AND sid=?").bind(code, s(p.sid, 40)).first();
    for (const c of corrections.slice(0, Math.max(0, 3 - have.n))) await saveMistake(env, code, p.sid, sc, { said: c.said, better: c.better, hint_zh: c.why_zh, meaning_zh: c.meaning_zh });
    const rec = { at: now, scenario: sc.id, title: sc.title, level, minutes: Math.min(60, Math.max(1, +p.minutes || 1)), scores: r.scores || {} };
    await env.DB.prepare("INSERT INTO sessions (code, at, data) VALUES (?, ?, ?)").bind(code, now, JSON.stringify(rec)).run();
    return json(r);
  }
  return err("not found", 404);
}

// ---------- 后台 /admin ----------
const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = (kind) => ({ trial: "TRY-", interview: "IV-", ivtrial: "IVT-", ivseason: "IVS-", apply: "AP-", aptrial: "APT-", ypap30: "APM-", ypjob30: "IVM-", ypap90: "APQ-", ypjob90: "IVQ-", ypall90: "YP-", ypall30: "YP2-" }[kind] || "LX-") + [...crypto.getRandomValues(new Uint8Array(8))].map((x) => ALPH[x % ALPH.length]).join("");

async function handleAdmin(req, env, iv) {
  const b = await req.json();
  if (!env.ADMIN_PASSWORD || b.password !== env.ADMIN_PASSWORD) return err("密码不对", 401);
  const c = normCode(b.code);
  if (iv && /^user/.test(b.action || "")) { await ypInit(env); return await ypAdmin(env, b, Date.now()); }
  switch (b.action) {
    case "create": {
      const kind = iv ? (IV_KINDS.includes(b.kind) ? b.kind : "interview") : b.kind === "trial" ? "trial" : "member";
      const n = Math.min(100, Math.max(1, +b.count || 1));
      const days = Math.min(400, Math.max(1, +b.days || YP_KIND_DAYS[kind] || (kind === "trial" || kind === "ivtrial" || kind === "aptrial" ? 3 : kind === "interview" || kind === "apply" ? 14 : kind === "ivseason" ? 90 : 31)));
      const cap = Math.min(5000, Math.max(5, +b.cap || (kind === "trial" ? 60 : kind === "ivtrial" || kind === "aptrial" ? 20 : kind === "interview" || kind === "apply" ? 400 : kind === "ivseason" ? 1500 : /^yp/.test(kind) ? YP_PAID_CAP : DEFAULT_CAP)));
      if (kind === "ivseason") {
        const se = await seasonInfo(env);
        if (se.made + n > se.seats && !b.force) return err(`春招季卡限 ${se.seats} 席，已生成 ${se.made} 张（含未激活）。最多还能生成 ${Math.max(0, se.seats - se.made)} 张，要加席位请先改席位数。`);
      }
      if (kind === "member") {
        const st = await seatInfo(env);
        if (n > st.left && !b.force) return err(`本期只剩 ${st.left} 个席位（共 ${st.seats}）。要加席位请先在「本期设置」里改席位数。`);
      }
      const later = b.activate !== false; // 默认：学员第一次使用时才开始计时
      const out = [];
      for (let i = 0; i < n; i++) {
        const k = newCode(kind);
        await env.DB.prepare("INSERT INTO codes (code, kind, exp, days, cap, note, created) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(k, kind, later ? 0 : Date.now() + days * DAY, days, cap, s(b.note, 100), Date.now()).run();
        out.push(k);
      }
      return json({ codes: out, expires: later ? `首次使用起 ${days} 天` : day(Date.now() + days * DAY) });
    }
    case "list": {
      const rows = (await env.DB.prepare("SELECT c.code, c.kind, c.exp, c.cap, c.note, c.disabled, c.devices, COALESCE(u.turns,0) AS turns FROM codes c LEFT JOIN usage u ON u.code=c.code AND u.month=? WHERE c.kind " + (iv ? "IN" : "NOT IN") + " (" + IV_KINDS.map((k) => "'" + k + "'").join(",") + ") ORDER BY c.created DESC LIMIT 300").bind(month()).all()).results;
      return json({ seats: iv ? await seasonInfo(env) : await seatInfo(env), rows: rows.map((r) => ({ ...r, exp: r.exp ? day(r.exp) : "未激活", devices: JSON.parse(r.devices || "[]").length })) });
    }
    case "export": {
      const kind = iv ? (IV_KINDS.includes(b.kind) ? b.kind : "interview") : b.kind === "trial" ? "trial" : "member";
      const rows = (await env.DB.prepare("SELECT code FROM codes WHERE kind=? AND exp=0 AND disabled=0 ORDER BY created").bind(kind).all()).results;
      return json({ codes: rows.map((r) => r.code) });
    }
    case "disable":
      await env.DB.prepare("UPDATE codes SET disabled=1 WHERE code=?").bind(c).run();
      return json({ ok: true });
    case "unbind":
      await env.DB.prepare("UPDATE codes SET devices='[]', seen='{}' WHERE code=?").bind(c).run();
      return json({ ok: true });
    case "extend": {
      const days = Math.min(400, Math.max(1, +b.days || 31));
      const r = await env.DB.prepare("SELECT exp, days FROM codes WHERE code=?").bind(c).first();
      if (!r) return err("没有这个兑换码");
      if (!r.exp) { await env.DB.prepare("UPDATE codes SET days=?, disabled=0 WHERE code=?").bind((r.days || 31) + days, c).run(); return json({ ok: true, expires: `首次使用起 ${(r.days || 31) + days} 天` }); }
      const exp = Math.max(r.exp, Date.now()) + days * DAY;
      await env.DB.prepare("UPDATE codes SET exp=?, disabled=0 WHERE code=?").bind(exp, c).run();
      return json({ ok: true, expires: day(exp) });
    }
    case "getSeason":
      return json(await seasonInfo(env));
    case "setSeason":
      await putSetting(env, "ivseason", { name: s(b.name, 40) || DEFAULT_SEASON.name, seats: Math.max(1, Math.min(10000, +b.seats || 50)) });
      return json(await seasonInfo(env));
    case "getCohort":
      return json({ ...DEFAULT_COHORT, ...(await getSetting(env, "cohort", {})) });
    case "setCohort":
      await putSetting(env, "cohort", { name: s(b.name, 40) || DEFAULT_COHORT.name, seats: Math.max(1, Math.min(10000, +b.seats || 30)), buy: s(b.buy, 200) || DEFAULT_COHORT.buy });
      return json({ ok: true, ...(await seatInfo(env)) });
    case "getScenarios":
      return json({ extra: await getSetting(env, "extra", []) });
    case "setScenarios": {
      let list;
      try { list = JSON.parse(b.json); } catch { return err("JSON 格式不对"); }
      if (!Array.isArray(list)) return err("最外层要是 [ ] 列表");
      for (const x of list) for (const k of ["id", "title", "role", "setting", "task", "hints", "opener", "behaviour"]) if (!x[k]) return err(`有场景缺少 ${k}`);
      await putSetting(env, "extra", list);
      return json({ ok: true, count: list.length });
    }
  }
  return err("unknown action");
}

export default {
  async fetch(req, env, ctx) {
    SITE_VERIFY_ENV = (env && env.SITE_VERIFY_META) || "";
    SITE_VERIFY_FILES_ENV = (env && env.SITE_VERIFY_FILES) || "";
    const url = new URL(req.url);
    if (req.method === "GET" && url.pathname === "/" + INDEXNOW_KEY + ".txt") return new Response(INDEXNOW_KEY, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
    if (req.method === "GET" && ctx && ctx.waitUntil && !INOW_DONE[url.hostname]) ctx.waitUntil(indexNowPing(env, url));
    if (req.method === "GET" || req.method === "HEAD") { const vf = verifyFile(url); if (vf !== null) return new Response(req.method === "HEAD" ? null : vf, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } }); }
    try {
      if (isIV(url) && req.method === "GET") { const r = await ypRoute(req, env, url); if (r) return r; }
      if (req.method === "GET" && isIV(url) && /^\/(qiuzhi|liuxue)\/?$/.test(url.pathname)) return new Response(seoPage(IV_HTML, url), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
      if (req.method === "GET") { const f = seoFiles(url); if (f) return new Response(f[0], { headers: { "content-type": f[1] + "; charset=utf-8", "cache-control": "public, max-age=3600" } }); }
      if (req.method === "GET" && !isIV(url) && url.pathname === "/slang.json") return new Response(JSON.stringify({ groups: SLANG_GROUPS, tone: SLANG_TONE, items: SLANG }), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=3600" } });
      if (req.method === "GET" && !isIV(url) && /^\/(ai-kouyu|yingyu-kouyu|liyu|presentation|en)\/?$/.test(url.pathname)) return new Response(ysPage(env, url), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
      if (req.method === "GET" && url.pathname === "/") return new Response(isIV(url) ? seoPage(IV_HTML, url) : ysPage(env, url), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
      if (req.method === "GET" && url.pathname === "/manifest.webmanifest") return new Response(JSON.stringify(isIV(url) ? { ...MANIFEST, name: "樱答 · Cherry Pick", short_name: "樱答", start_url: "/app", background_color: "#F1F3F6", theme_color: "#18213A" } : MANIFEST), { headers: { "content-type": "application/manifest+json", "cache-control": "public, max-age=86400" } });
      if (req.method === "GET") { // 标志和图标：樱答用「答」，樱说用「说」
        const B = BRAND[isIV(url) ? "yd" : "ys"], P = url.pathname, bin = (b64, type) => new Response(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), { headers: { "content-type": type, "cache-control": "public, max-age=86400" } });
        const m = P.match(/^\/icon-(180|192|512)\.png$/); if (m) return bin(B.png[m[1]], "image/png");
        if (P === "/apple-touch-icon.png" || P === "/apple-touch-icon-precomposed.png") return bin(B.png["180"], "image/png");
        if (P === "/favicon.ico") return bin(B.ico, "image/x-icon");
        if (P === "/favicon.svg" || P === "/logo.svg") return new Response(P === "/logo.svg" ? B.mark : B.svg, { headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=86400" } });
      }
      if (req.method === "GET" && url.pathname === "/admin") return new Response(isIV(url) ? IV_ADMIN_HTML : ADMIN_HTML, { headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex" } });
      if (url.pathname.startsWith("/api/")) {
        await init(env);
        if (url.pathname === "/api/info") return json(isIV(url) ? await ivInfo(env) : await seatInfo(env));
        if (req.method !== "POST") return err("method", 405);
        if (url.pathname.startsWith("/api/ys/")) return isIV(url) ? err("找不到该功能", 404) : await ysAccount(req, env, url.pathname);
        if (url.pathname === "/api/admin") return await handleAdmin(req, env, isIV(url));
        if (isIV(url) && url.pathname === "/api/alipay/notify") return await alipayNotify(req, env, Date.now());
        if (isIV(url) && url.pathname === "/api/afdian/webhook") return await afdWebhook(req, env, Date.now());
        if (isIV(url)) { // 樱答账号：带 tok 的请求和 /api/yp/* 走账号逻辑；带兑换码的旧版页面照旧
          const p = await req.clone().json().catch(() => ({}));
          if (p.tok || url.pathname.startsWith("/api/yp/")) { await ypInit(env); return await ypAccount(req, env, url.pathname, p, Date.now()); }
        }
        return await handleApi(req, env, url.pathname, isIV(url));
      }
      return new Response("Not found", { status: 404 });
    } catch (e) {
      return err(e.message || "出错了", 400);
    }
  },
};
