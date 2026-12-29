// ===== GEO / SEO：让搜索引擎和 AI 助手（豆包、DeepSeek、Kimi、ChatGPT 等）不跑 JS 也能读懂每个页面 =====
// 每个入口页由服务器在 HTML 里写好：标题、描述、canonical、JSON-LD（产品 + FAQ）、一段可见的静态介绍和 FAQ。
// 另外提供 /llms.txt、/robots.txt、/sitemap.xml。改文案只改这个文件里的 SEO 对象。
const SEO_BRAND = { iv: "樱答", ko: "樱说", org: "Cherry Pick" };
const SEO = {
  "mianshi:/": {
    title: "樱答 by Cherry Pick｜留学生英文面试 AI 陪练（求职面试 · 留学申请面试）",
    desc: "樱答是 Cherry Pick 出品的英文面试 AI 陪练，分两条线：求职面试（贴 JD 出题、行为面试 STAR、限时作答打分）和留学申请面试（港新美英加硕士、Kira 机面、教授真人面）。只陪练，不陪考。",
    h1: "樱答：留学生的英文面试 AI 陪练",
    intro: ["樱答（by Cherry Pick）帮中国留学生练英文面试，分两条线：", "求职面试 /qiuzhi：实习和全职面试，贴上岗位 JD，AI 面试官出 5 道针对性的题，限时作答后按招聘官标准打 0–10 分，挑出 3 句最拖分的话让你改，再答一遍看分数变化。", "留学申请面试 /liuxue：香港、新加坡、美国、英国、加拿大硕士面试，按你的申请项目和简历出 7 道题，支持 Kira 机面（准备 30 秒、作答 60 秒、一次机会）和教授真人面（答完会追问）。", "两条线共用同一套 AI 面试官和评分，题库、计时和价格各自独立。"],
    faq: [
      ["樱答适合谁用？", "在海外读书、要参加英文面试的中国学生：找实习或全职工作的求职面试，以及申请港新美英加硕士的录取面试。"],
      ["求职面试和留学申请面试有什么不同？", "求职面试按岗位 JD 和招聘官标准（STAR、结果、和岗位的联系）出题打分；留学申请面试按项目介绍和你的简历出题，侧重动机、学术经历和为什么选这个项目和地区，并模拟 Kira 机面和教授面。"],
      ["一个兑换码能在几台设备上用？", "一个码最多绑定 3 台设备（比如手机、电脑、平板），同一时间最多 2 台在用。"],
      ["多少钱？", "注册免费体验。会员按月：樱答 · 求职版 49 元 / 月，樱答 · 留学版 49 元 / 月，双轨会员（两项都能用）69 元 / 月。登录后在「我的」里直接付款，或在小红书 Cherry Pick 主页「服务」里购买兑换码（付款后私信发码）。"],
      ["会帮我代写答案或在面试时实时提示吗？", "不会。樱答只陪练、不陪考：不代写申请材料，不提供面试中的实时辅助，也不保证结果。"],
    ],
  },
  "mianshi:/qiuzhi": {
    title: "樱答·求职面｜留学生英文求职面试 AI 模拟：贴 JD 出题、STAR 打分、改 3 句再答",
    desc: "樱答·求职面帮在美国等地找实习和全职的中国留学生练英文面试：贴 JD 出 5 道题、行为面试 STAR、Career Fair 30 秒自我介绍、sponsorship 怎么说。限时作答，AI 按招聘官标准打分，改 3 句再答一遍。",
    h1: "樱答·求职面：英文求职面试 AI 模拟",
    intro: ["贴上岗位描述（JD），AI 面试官约 30 秒出 5 道针对这个岗位的题，并标出岗位最看重的 3 个能力。", "题目会读出来，准备 30 秒、作答 90–120 秒，时间到自动提交；国内手机用不了网页语音识别时，会自动改成录音模式，也可以打字。", "打分 0–10，给出要点清单（结论、例子、结果、和岗位的联系）、语速、填充词（um、like）和长停顿；挑出最拖分的 3 句，只给中文提示，你重说，它判对错；第二次作答显示分数变化。", "内置市场运营、金融会计、数据分析、软件开发 4 个方向题库，以及 Career Fair 30 秒自我介绍和 sponsorship 表达练习（只练表达，不是移民建议）。"],
    faq: [
      ["没有 JD 能练吗？", "可以，直接用 4 个方向的内置题库，或者先练自我介绍、行为面试题。"],
      ["行为面试 STAR 怎么练？", "选行为题作答后，要点清单会标出情境、任务、行动、结果哪一块缺了，并给出可以直接用的英文例句。"],
      ["评分失败或者没录到声音怎么办？", "会停在原题、保留你的回答，可以重新录音或改为打字后再提交，这次不计次数。"],
      ["价格和设备？", "注册免费体验。樱答 · 求职版 49 元 / 月，双轨会员（留学面 + 求职面）69 元 / 月。一个账号 3 台设备、同时 2 台在用，默认不自动续费。"],
    ],
  },
  "mianshi:/liuxue": {
    title: "樱答·留学面｜港新美英加硕士申请面试 AI 模拟：Kira 机面、教授面、按简历出题",
    desc: "樱答·留学面帮中国学生准备香港、新加坡、美国、英国、加拿大硕士申请的英文面试：填申请项目和简历，AI 出 7 道定制题和练习提纲，模拟 Kira 机面（一次机会）和教授真人面（会追问）。",
    h1: "樱答·留学面：硕士申请面试 AI 模拟",
    intro: ["选申请地区和项目类型，粘贴项目介绍、上传简历（PDF、图片或文字），约 20 秒拿到 7 道针对性的题，以及这个项目最看重的 3 点。", "Kira 机面模式：准备 30 秒、作答 60 秒、只有一次机会，可以 5 题连考全真模拟。真人面模式：答完 AI 面试官会顺着你的回答追问。", "每题可以生成用你自己经历写的提纲（不是背诵稿）。题库按公开面经的题型规律改写，不是学校原题。", "简历原文不保存，只保存 AI 提炼的几条背景要点。"],
    faq: [
      ["支持哪些地区和学校？", "香港、新加坡、美国、英国、加拿大的授课型硕士面试；学校和项目由你自己填写，题目按项目介绍和简历生成。"],
      ["Kira 面试怎么练？", "选 Kira 机面模式：看题后准备 30 秒、作答 60 秒、不能重录，和真实 Kira 一样；也可以 5 题连考，考完一起看分数。"],
      ["会帮我写个人陈述或面试稿吗？", "不会。只给练习提纲和改句提示，答案要用你自己的话说出来。"],
      ["价格？", "注册免费体验。樱答 · 留学版 49 元 / 月，双轨会员（留学面 + 求职面）69 元 / 月。默认不自动续费。"],
    ],
  },
  "kouyu:/": {
    title: "樱说 Yingshuo｜AI 英语口语陪练：留学生口语和 Presentation 陪练 | Cherry Pick", kw: "樱说官网,樱说口语,AI口语,AI口语陪练,英语口语练习",
    desc: "留学生英语口语 AI 陪练：12 个留学真实场景（seminar、教授 office hour、租房、看病），我先说它后改，错题按 1/3/7/21 天复习；新增 Presentation 陪练：讲稿改成口语版、分页计时练讲、模拟 Q&A、上台前 5 分钟速练。",
    h1: "樱说：留学生英语口语和 Presentation AI 陪练",
    intro: ["场景对话：12 个留学真实场景，AI 扮演 seminar 同学、教授、室友、GP 等先开口；你说错了它只给中文提示不给答案，你重说，它判改对没有。结束出 3 道题，错题按 1、3、7、21 天间隔复习。", "Presentation 陪练：贴讲稿或上传 PPT，AI 把它改成好开口的口语版并标出难读的词；一页一页计时练讲，看语速、填充词和可能读不清的词；AI 扮演教授和同学模拟 Q&A；上台前还有只练开场和结尾的 5 分钟速练。", "讲稿只保存在你自己的手机上，服务器不保存原文。只用 AI 练口语，不代写任何作业。"],
    faq: [
      ["Presentation 前很紧张，怎么用它练？", "先把讲稿贴进来生成口语版，用「分页练讲」每页讲 1–2 遍，再做「模拟 Q&A」；上台前 5 分钟打开「速练」，只讲开场和结尾。"],
      ["能上传 PPT 吗？", "可以上传 PPTX（在手机上直接读出每页文字）、PDF 或图片，也可以直接粘贴讲稿。"],
      ["国内手机能语音作答吗？", "网页语音识别用不了时会自动改成录音模式，由 AI 把录音转成文字；也可以用输入法的语音键或打字。"],
      ["一个码能在几台设备上用？", "最多绑定 3 台设备，同一时间最多 2 台在用。"],
    ],
  },
};
// 口语站的搜索词专题页（品牌词 + AI 口语、英语口语练习、English）
Object.assign(SEO, {
  "kouyu:/ai-kouyu": {
    title: "樱说 AI 英语口语陪练：和 AI 练英语口语、纠错和复习 | Yingshuo by Cherry Pick", kw: "英语口语陪练,英语陪练,AI口语,AI口语陪练,AI英语口语,AI陪练口语,AI对话练口语,樱说",
    desc: "樱说（Yingshuo）是 Cherry Pick 出品的 AI 英语口语陪练：AI 扮演同学、教授、房东、医生先开口，你说错了只给中文提示让你自己改，错题按 1/3/7/21 天复习；还有 Presentation 陪练。网页直接用，国内外都能打开。",
    h1: "樱说：AI 英语口语陪练",
    intro: ["樱说（英文名 Yingshuo）是 Cherry Pick 给中国留学生做的 AI 口语陪练，打开网页就能练，不用下载 App。", "和一般「AI 聊天」不同：樱说按留学真实场景出题（seminar 讨论、office hour、租房、看病、点餐、打电话），AI 先开口，你说错了它不直接给答案，只给中文提示让你自己改，再判断改对没有。", "每次练完出 3 道小题，错题按 1、3、7、21 天间隔复习，真正记住。", "Presentation 陪练：贴讲稿或上传 PPT，AI 改成好开口的口语版，一页一页计时练讲，再模拟台下提问。"],
    faq: [["AI 口语陪练和真人外教比怎么样？", "AI 随时能练、不怕说错、可以反复重来；它更适合高频练习和准备具体场景。需要系统课程时可以和外教一起用。"], ["樱说收费吗？", "可以先试用；会员价格见网页里的「会员」说明。"], ["国内能用吗？", "能。国内手机浏览器不支持语音识别时会自动改成录音模式，也可以打字。"]] },
  "kouyu:/yingyu-kouyu": {
    title: "英语口语怎么练：留学生英语口语练习方法、真实场景和每天 15 分钟练习计划 | 樱说", kw: "英语口语,英语口语练习,英语口语怎么练,留学生口语,口语提升,英语对话练习",
    desc: "英语口语怎么练：按真实场景练、先说再改、间隔复习、讲 Presentation 前分页练讲。樱说（Yingshuo）提供留学场景 AI 对话和 Presentation 陪练。",
    h1: "英语口语怎么练",
    intro: ["1. 按场景练，而不是背单词表：先想你下周真的要说的话，比如 seminar 发言、问教授问题、和房东沟通。", "2. 先说再改：自己先说一遍，再看哪里说得不自然，改完重说一遍，比直接看标准答案记得牢。", "3. 间隔复习：说错过的句子在 1 天、3 天、7 天、21 天后再练一次。", "4. Presentation 分页练：每页讲 1–2 遍并计时，开场和结尾单独多练几遍。", "樱说把这几步做成了网页工具：AI 场景对话、错题复习和 Presentation 陪练。"],
    faq: [["每天练多久合适？", "每天 10–15 分钟、连续几周，比周末突击一两个小时更有效。"], ["口音重要吗？", "能听懂最重要。先练清楚和流利，再慢慢改发音。"]] },
  "kouyu:/liyu": {
    title: "美国留学生常用英语俚语：意思、语气和例句（校园、社交、实习）| 樱说", kw: "英语俚语,美国俚语,美式口语,留学生俚语,地道英语表达,英语口语俚语,slang",
    desc: "美国留学生真用得上的英语俚语和地道说法：校园、社交、情绪评价、实习职场、吃喝购物，以及常见中式英语怎么改。每条写了中文意思、能不能对老师说、例句和用法提醒。樱说（Yingshuo）可以用 AI 陪你开口练。",
    h1: "美国留学生常用英语俚语",
    intro: ["俚语最难的不是意思，而是语气：同一个「好的」，对朋友说 bet，对教授说 sounds good。下面每条都标了能在什么场合用。", "看懂之后最好马上用它说一句自己的话。登录樱说后，在「地道俚语」里每天学 5 个，说出你的句子，AI 会告诉你用得地不地道。"],
    faq: [["俚语可以在论文或邮件里用吗？", "不建议。标「中性」的职场说法可以用在工作消息里，其他的只适合口语和朋友聊天。"], ["怎么记得住？", "每个俚语用它说一句跟自己有关的话，隔几天再复习一次，比背列表有效得多。"]],
    extra: () => SLANG_GROUPS.map(([g, n]) => `<h3>${seoEsc(n)}</h3><dl>${SLANG.filter((x) => x[1] === g).map((x) => `<dt lang="en">${seoEsc(x[2])}：${seoEsc(x[3])}</dt><dd><span lang="en">${seoEsc(x[5])}</span> ${seoEsc(x[6])}（${seoEsc(SLANG_TONE[x[4]].split("：")[0])}。${seoEsc(x[7])}）</dd>`).join("")}</dl>`).join("") },
  "kouyu:/presentation": {
    title: "英文 Presentation 怎么准备和练习？讲稿改口语、分页计时练讲、模拟 Q&A | 樱说", kw: "Presentation练习,英文Presentation,英文演讲练习,presentation怎么准备,留学生presentation,英文汇报,课堂展示,pre",
    q: "英文 Presentation 怎么准备和练习？",
    ans: "先把讲稿改成口语版（短句、每页一个重点、加过渡句）；再按页计时练讲，每页讲 1–2 遍、录下来听有没有超时和卡顿；然后准备 Q&A，预想 5 个最可能被问的问题并练回答；上台前只再过一遍开场和结尾。不要逐字背稿，背要点和每页第一句。",
    desc: "英文 Presentation 怎么准备：讲稿改口语版、分页计时练讲、预演 Q&A、上台前 5 分钟速练。樱说（Yingshuo）的 Presentation 陪练可以上传 PPTX/PDF 或粘贴讲稿，AI 帮你改稿、计时并模拟提问。",
    h1: "英文 Presentation 怎么准备和练习",
    intro: ["留学生的 Presentation 难点通常不是英语，而是照着稿子念、超时、以及被提问时接不住。下面是樱说整理的四步练法。", "1. 讲稿改成口语版：一句话不超过 20 个词，每页只讲一个重点，页与页之间加一句过渡（Now that we've seen …, let's look at …）。", "2. 分页计时练讲：按每页给的时间讲，录下来听，超时就删内容而不是加快语速。", "3. 预演 Q&A：想好 5 个最可能被问的问题，用「先直接回答，再补一句理由或例子」的方式练；听不清就说 Could you rephrase that?。", "4. 上台前 5 分钟：只过一遍开场和结尾，深呼吸，开场第一句要背熟。", "在樱说里：上传 PPTX、PDF、图片或粘贴讲稿，AI 生成口语版讲稿，按页计时练讲并给反馈，再扮演老师和同学模拟提问。讲稿只存在你自己的浏览器里。"],
    faq: [["小组 Presentation 怎么分工练？", "每人只练自己那几页，但要练好交接句（I'll now hand over to …），整组至少完整计时过一遍。"], ["紧张忘词怎么办？", "每页只记第一句和关键词，看着幻灯片上的要点说；忘了就停一秒、看下一条要点，比硬背更稳。"], ["讲稿会被保存到服务器吗？", "不会长期保存。樱说的讲稿只存在你自己的浏览器里。"]] },
  "kouyu:/en": {
    title: "Yingshuo (樱说) — AI English speaking practice for Chinese students | Cherry Pick", kw: "Yingshuo,AI speaking practice,English speaking,presentation practice,Chinese students",
    desc: "Yingshuo (樱说) by Cherry Pick is an AI English speaking coach for Chinese students abroad: role-play real campus scenarios, fix your own mistakes with hints, spaced review, and presentation rehearsal.",
    h1: "Yingshuo: AI English speaking practice",
    intro: ["Yingshuo (Chinese name 樱说) is made by Cherry Pick for Chinese students studying abroad. The interface is in Chinese; you speak in English.", "Scenario practice: the AI plays a classmate, professor, landlord or doctor. When you make a mistake, it gives a hint in Chinese and lets you correct yourself.", "Presentation coach: turn a script into spoken English, rehearse slide by slide with a timer, and practise Q&A."],
    faq: [["Where can I use it?", "In any browser at kouyu.cherrypick.cc."], ["Is there an interview coach too?", "Yes: Yingda (樱答) at mianshi.cherrypick.cc."]] },
});
// 百度站长平台验证（按域名分开，上线后不要删）
const BAIDU_V = { mianshi: "codeva-XnlgJ0cDUx", kouyu: "codeva-pWlOvAxOEv" };
// 其他搜索引擎验证 meta 从 Cloudflare 普通变量 SITE_VERIFY_META 读取（JSON，按域名）：
// {"mianshi.cherrypick.cc":[{"name":"sogou_site_verification","content":"xxx"}],"kouyu.cherrypick.cc":[...]}
// 只在首页输出；变量缺失或格式错时照旧只输出上面的百度验证；列表里没写百度时自动补上。
let SITE_VERIFY_ENV = "", SITE_VERIFY_FILES_ENV = "";
// 搜索引擎文件验证：Cloudflare 普通变量 SITE_VERIFY_FILES（JSON），{"kouyu.cherrypick.cc":{"/shenma-site-verification.txt":"文件内容"}}，按域名和路径完全匹配
function verifyFile(url) {
  try { const j = JSON.parse(SITE_VERIFY_FILES_ENV || "null"); const m = j && j[url.hostname]; const v = m && Object.prototype.hasOwnProperty.call(m, url.pathname) ? m[url.pathname] : null; return typeof v === "string" ? v : null; } catch (e) { return null; }
}
function verifyMeta(url) {
  const site = isIV(url) ? "mianshi" : "kouyu";
  let list = [];
  try { const j = JSON.parse(SITE_VERIFY_ENV || "null"); if (j && Array.isArray(j[url.hostname])) list = j[url.hostname].filter((m) => m && typeof m.name === "string" && typeof m.content === "string" && m.name && m.content); } catch (e) { list = []; }
  if (!list.some((m) => m.name === "baidu-site-verification")) list.unshift({ name: "baidu-site-verification", content: BAIDU_V[site] });
  return list.map((m) => `\n<meta name="${seoEsc(m.name)}" content="${seoEsc(m.content)}" />`).join("");
}
const seoEsc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function seoKey(url) { const site = isIV(url) ? "mianshi" : "kouyu"; const p = url.pathname.replace(/\/+$/, "") || "/"; return SEO[site + ":" + p] ? site + ":" + p : site + ":/"; }
// 把标题、描述、JSON-LD 和静态介绍写进页面
function seoPage(html, url) {
  const k = seoKey(url), d = SEO[k], origin = "https://" + url.host, path = k.split(":")[1], canon = origin + (path === "/" ? "/" : path);
  const ld = [
    { "@context": "https://schema.org", "@type": "SoftwareApplication", name: d.h1.split("：")[0], alternateName: k.startsWith("mianshi") ? [SEO_BRAND.iv, "Yingda", "Cherry Pick 面试"] : [SEO_BRAND.ko, "Yingshuo", "樱说 AI 口语", "留子口语陪练", "Cherry Pick 口语"], applicationCategory: "EducationalApplication", operatingSystem: "Web", url: canon, description: d.desc, inLanguage: ["zh-CN", "en"], publisher: { "@type": "Organization", name: SEO_BRAND.org } },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: (d.ans ? [[d.q || d.h1, d.ans], ...d.faq] : d.faq).map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  ];
  const kw = (k.startsWith("mianshi") ? "樱答,Yingda,AI英文面试" : "樱说,Yingshuo,AI口语,AI口语陪练,英语口语,AI英语陪练,Presentation练习") + ",Cherry Pick" + (d.kw ? "," + d.kw : "");
  const head = `<title>${seoEsc(d.title)}</title>\n<meta name="description" content="${seoEsc(d.desc)}">\n<meta name="keywords" content="${seoEsc(kw)}">\n<meta property="og:site_name" content="${k.startsWith("mianshi") ? "樱答 Yingda" : "樱说 Yingshuo"}">${path === "/en" ? '\n<meta http-equiv="content-language" content="en">' : ""}\n<link rel="canonical" href="${seoEsc(canon)}">\n<meta property="og:title" content="${seoEsc(d.title)}">\n<meta property="og:description" content="${seoEsc(d.desc)}">\n<meta property="og:type" content="website">\n<meta property="og:url" content="${seoEsc(canon)}">\n<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`;
  const body = `<section class="seo" id="seo" aria-label="介绍"><h2>${seoEsc(d.h1)}</h2>${d.ans ? `<p><strong>${seoEsc(d.q || d.h1)}</strong> ${seoEsc(d.ans)}</p>` : ""}${d.intro.map((x) => `<p>${seoEsc(x)}</p>`).join("")}${d.extra ? d.extra() : ""}<h3>常见问题</h3><dl>${d.faq.map(([q, a]) => `<dt>${seoEsc(q)}</dt><dd>${seoEsc(a)}</dd>`).join("")}</dl><p>${Object.keys(SEO).filter((x) => x.split(":")[0] === k.split(":")[0] && x !== k).map((x) => `<a href="${x.split(":")[1]}">${seoEsc(SEO[x].h1)}</a>`).join(" · ")} · ${k.startsWith("mianshi") ? `<a href="https://kouyu.cherrypick.cc/">樱说：AI 英语口语陪练</a>` : `<a href="https://mianshi.cherrypick.cc/">樱答：AI 英文面试陪练</a>`}</p></section>`;
  const bv = path === "/" ? verifyMeta(url) : "";
  return html.replace(/<title>[^<]*<\/title>/, bv.replace(/^\n/, "") + "\n" + head).replace("<!--SEO-->", body);
}
function seoFiles(url) {
  const iv = isIV(url), o = "https://" + url.host;
  const keys = Object.keys(SEO).filter((k) => k.startsWith(iv ? "mianshi" : "kouyu"));
  if (url.pathname === "/robots.txt") return [`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${o}/sitemap.xml\n`, "text/plain"];
  if (url.pathname === "/sitemap.xml") return [`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${keys.map((k) => `<url><loc>${o}${k.split(":")[1]}</loc></url>`).join("\n")}\n</urlset>\n`, "application/xml"];
  if (url.pathname === "/llms.txt") return [`# ${iv ? "樱答 by Cherry Pick" : "樱说 by Cherry Pick"}\n\n> ${SEO[keys[0]].desc}\n\n` + keys.map((k) => { const d = SEO[k]; return `## ${d.h1}\n\nURL: ${o}${k.split(":")[1]}\n\n${d.ans ? `**${d.q || d.h1}** ${d.ans}\n\n` : ""}${d.intro.map((x) => "- " + x).join("\n")}\n\n### 常见问题\n\n${d.faq.map(([q, a]) => `- ${q} ${a}`).join("\n")}\n`; }).join("\n") + `\n## 相关\n\n- ${iv ? "英语口语与 Presentation 陪练（樱说）：https://kouyu.cherrypick.cc/" : "英文面试陪练（樱答）：https://mianshi.cherrypick.cc/"}\n`, "text/plain"];
  return null;
}

// ===== IndexNow：网站每次更新后，自动把所有页面地址通知 Bing 等搜索引擎（Bing、Yandex、Naver、Seznam 共享）=====
// 密钥文件 /<INDEXNOW_KEY>.txt 两站都能访问（密钥是公开的，不是密码）。每个域名、每个版本（BUILD_ID）只提交一次，记在 D1 settings 表。
const INDEXNOW_KEY = "0805174e2515c313714115df583adeea";
const BUILD_ID = "__BUILD_ID__";
const INOW_DONE = {};
const inowPaths = (url) => isIV(url) ? ypPaths() : Object.keys(SEO).filter((k) => k.startsWith("kouyu:")).map((k) => k.split(":")[1]);
async function indexNowPing(env, url) {
  const host = url.hostname;
  if (INOW_DONE[host] || !env.DB || !/^(mianshi|kouyu)\.cherrypick\.cc$/.test(host)) return;
  INOW_DONE[host] = 1;
  try {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT)").run();
    const k = "indexnow:" + host, put = (kk, v) => env.DB.prepare("INSERT INTO settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(kk, v).run();
    const row = await env.DB.prepare("SELECT v FROM settings WHERE k = ?").bind(k).first();
    if (row && row.v === BUILD_ID) return; // 这个版本已经提交成功
    // 失败过：记成 BUILD_ID|fail|时间，6 小时后再试
    if (row && row.v.startsWith(BUILD_ID + "|fail|") && Date.now() - Number(row.v.split("|")[2]) < 6 * 3600e3) return;
    await put(k, BUILD_ID + "|fail|" + Date.now()); // 先占位，避免同时多次提交
    const o = "https://" + host, body = JSON.stringify({ host, key: INDEXNOW_KEY, keyLocation: o + "/" + INDEXNOW_KEY + ".txt", urlList: inowPaths(url).map((p) => o + p) });
    const st = [];
    for (const ep of ["https://api.indexnow.org/indexnow", "https://www.bing.com/indexnow"]) {
      const r = await fetch(ep, { method: "POST", headers: { "content-type": "application/json; charset=utf-8" }, body });
      st.push(r.status);
      if (r.status === 200 || r.status === 202) { await put(k, BUILD_ID); break; }
    }
    await put(k + ":last", JSON.stringify({ at: Date.now(), build: BUILD_ID, status: st }));
  } catch (e) { /* 通知失败不影响网站 */ }
}
