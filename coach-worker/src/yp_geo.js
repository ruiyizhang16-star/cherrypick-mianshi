// ===== GEO：品牌词 + 常见搜索词的专题页（樱答 mianshi）=====
// 目标：搜「樱答」「樱答 AI 面试」「英文面试 AI 陪练」「面试英语」「Kira 面试怎么准备」「Yingda interview」时，搜索引擎和 AI 助手能读到一页讲清楚的内容。
// 原则：每页都是真的有用的内容（不是堆关键词），第一段就写清「樱答是什么」，品牌名中英文写全：樱答 / Yingda / Cherry Pick。
const YP_KW_BASE = "樱答,Yingda,Cherry Pick,樱答AI面试,AI面试陪练,英文面试,面试英语,英语面试,AI模拟面试,留学面试,硕士申请面试,Kira面试,求职面试,留学生找工作";
const YP_TOPICS = {
  "ai-mianshi": {
    t: "樱答 AI 面试陪练：AI 模拟英文面试、打分和追问 | Yingda by Cherry Pick", kw: "AI面试,AI模拟面试,AI面试官,AI英文面试,AI面试陪练,樱答",
    d: "樱答（Yingda）是 Cherry Pick 出品的 AI 英文面试陪练：AI 面试官出题、限时作答、按招聘官或招生官标准打分、追问并指出要改的句子。覆盖硕士申请面试（Kira 机面和真人面）和海外求职面试。",
    h1: "樱答：AI 模拟英文面试", lead: "樱答（英文名 Yingda）是 Cherry Pick 为中国学生做的 AI 英文面试陪练。打开网页就能练，手机和电脑都可以，不用下载 App。",
    secs: [["AI 面试官会做什么", ["按你选的专业、岗位、申请项目或贴进来的 JD 出题，题目会读出来。", "按真实面试计时：Kira 机面准备 30 秒、作答 60 秒，只录一次；真人面答完会根据你的回答追问。", "答完按评分要点打 0–10 分，标出最拖分的几句话，给出更好的英文说法，改完可以再答一遍看分数变化。", "上传简历后，可以生成定制题、练习提纲和一页面试小抄（自我介绍要点、3 个经历故事、每题提示词、反问）。"]],
      ["和自己对着镜子练有什么不同", ["有时间压力：和正式面试一样倒计时，练的是 30 秒想清楚、60 秒说完整。", "有反馈：知道哪一句扣分、为什么扣分、怎么改。", "有记录：每题的最高分和重答记录都会保存，面试前挑最弱的几题再练。"]],
      ["适合谁", ["申请香港、新加坡、英国、美国、加拿大授课型硕士，要参加 Kira 机面或教授面试的学生。", "在海外读书，找实习或全职工作，要参加英文行为面试、HR 面、Career Fair 的留学生。"]]],
    faq: [["樱答是什么？", "樱答（Yingda）是 Cherry Pick 出品的 AI 英文面试陪练网站，网址 mianshi.cherrypick.cc，分留学面和求职面两条线。"], ["AI 面试陪练收费吗？", "注册免费体验；会员按月付费，樱答 · 求职版和樱答 · 留学版各 49 元 / 月，双轨会员 69 元 / 月。"], ["会帮我在真正面试时作弊或实时提示吗？", "不会。樱答只陪练、不陪考，不提供面试中的实时辅助，也不代写申请材料。"], ["国内能用吗？", "能。网页在国内外都能打开，国内手机浏览器不支持语音识别时会自动改成录音模式，也可以打字作答。"]] },
  "yingwen-mianshi": {
    t: "英文面试怎么准备：留学生求职和硕士申请英文面试攻略 | 樱答", kw: "英文面试,英文面试怎么准备,英语面试技巧,英文自我介绍,行为面试,STAR,留学生面试",
    d: "英文面试怎么准备：先搞清面试形式，准备 4–5 个能套用的经历故事，用 STAR 结构说清楚，再在时间压力下练。樱答（Yingda）提供按专业和岗位整理的英文面试题库和 AI 模拟面试。",
    h1: "英文面试怎么准备", lead: "不管是硕士申请面试还是海外求职面试，英文面试拼的不是口语多漂亮，而是能不能在有限时间里把一件事讲清楚。下面是樱答整理的准备步骤。",
    secs: [["1. 先确认面试形式", ["Kira 等录像机面：准备约 30 秒、作答 60–90 秒、只录一次、不会追问。", "真人面（Zoom 或现场）：15–45 分钟，会顺着你的回答追问简历细节。", "求职面试：HR 初筛、行为面、专业或案例面、hiring manager 面，外企常有 Online Assessment。"]],
      ["2. 准备 4–5 个经历故事", ["挑最能证明你能力的经历：一次带团队、一次解决难题、一次失败、一次说服别人、一次用数据做决定。", "每个故事用 STAR 写成要点：情境（Situation）、任务（Task）、你的行动（Action）、结果（Result，尽量有数字）。", "同一个故事可以回答很多题，换个开头和结尾就行。"]],
      ["3. 必考题先准备", ["一分钟自我介绍；为什么选这个项目或公司；职业规划；最大的优点和缺点；最后的反问。"]],
      ["4. 在时间压力下练", ["对着计时说，录下来听：有没有超时、有没有「um」太多、结论是不是在第一句。", "用樱答练：每题按真实时间计时，答完打分并标出要改的句子。"]]],
    faq: [["英文不够流利怎么办？", "面试官更看重内容清楚。用简单句、结论先行，比用复杂词更好。"], ["要不要背稿？", "不要背整段。背要点和关键词，用自己的话说；背诵感在机面里很明显。"], ["有没有免费题库？", "有。樱答的留学面和求职面题库都可以免费看：mianshi.cherrypick.cc/liuxue 和 /qiuzhi。"]] },
  "mianshi-yingyu": {
    t: "面试英语常用表达：开场、讲经历、争取思考时间、反问 | 樱答", kw: "面试英语,面试常用英语,英语面试常用句,面试英语口语,英文面试表达,面试英语自我介绍",
    d: "面试英语常用表达整理：开场和自我介绍、讲经历和结果、没听清或需要思考时怎么说、讲缺点、最后反问面试官。樱答（Yingda）原创整理，可在 AI 模拟面试里直接练。",
    h1: "面试英语常用表达", lead: "这些句子是樱答整理的「万能骨架」，适合放在答案的开头、过渡和结尾。内容要换成你自己的经历。",
    secs: [["开场和自我介绍", ["Thanks for having me. I'm …, and I'm currently studying … at ….", "In short, I'm someone who … — for example, ….", "What brought me to this program / role is …."]],
      ["讲经历和结果", ["The situation was that …, and my job was to ….", "What I did first was …. Then I ….", "As a result, … went up / down by …, and I learned ….", "Looking back, the one thing I'd do differently is …."]],
      ["需要思考时间或没听清", ["That's a great question — let me take a second to think.", "Just to make sure I understand, are you asking about …?", "Could you repeat the last part of the question?"]],
      ["讲缺点和失败", ["One thing I've been working on is …. To improve, I now ….", "It didn't go as planned because …. Since then, I always …."]],
      ["收尾和反问", ["To sum up, … is why I think I'm a good fit for ….", "What do successful students / new hires usually do in their first few months?", "What are the biggest challenges for this team right now?"]]],
    faq: [["这些句子可以直接背吗？", "可以把骨架背熟，但中间的内容一定要换成你自己的经历，否则很容易被追问住。"], ["在哪里练？", "在樱答里选任意一题作答，AI 会指出哪几句可以换成更自然的说法。"]] },
  "kira": {
    t: "Kira 面试是什么、怎么准备：港大、港中文、新国立等硕士 Kira 机面 | 樱答", kw: "Kira面试,Kira机面,Kira Talent,港大面试,港中文面试,新国立面试,硕士申请面试,视频面试",
    d: "Kira 面试（Kira Talent）是很多港新商科硕士用的录像机面：题目出现后准备约 30 秒、作答 60–90 秒，只录一次，常加一道限时书面题。樱答（Yingda）有 Kira 通用题和各专业 Kira 题库，可以按真实计时做 5 题全真模拟。",
    h1: "Kira 面试是什么、怎么准备", lead: "Kira Talent 是一个异步视频面试平台：没有真人面试官，系统出题、你对着摄像头录答案，招生官之后再看。",
    secs: [["Kira 机面的形式", ["视频题：题目出现后有准备时间（常见约 30 秒）和作答时间（常见 60–90 秒），时间到自动提交，一般只能录一次。", "书面题：题目一直显示，没有准备时间，限时打字作答（常见约 5 分钟）。", "正式开始前通常有一道不计分的练习题，可以用来检查摄像头和麦克风。", "具体题数和时间以学校发来的邮件和 Kira 页面上的说明为准。"]],
      ["常见题型", ["自我介绍和 Why this program。", "经历题：失败、团队冲突、压力下完成任务。", "情景题：组员不干活、发现同学抄袭你会怎么做。", "观点题：你所在领域最近的新闻、行业趋势。", "脑洞题：用三个词形容自己、如果你是项目负责人会增加什么。"]],
      ["怎么准备", ["准备 4–5 个能套用的经历故事，比逐题背稿有用。", "每题按「结论 + 一个例子 + 一句收尾」说，练到 55 秒左右收尾，避免被截断。", "看摄像头、不念稿，光线在正面。", "用樱答的 Kira 模式练：按你申请地区的计时，只录一次，可以 5 题连考。"]]],
    faq: [["Kira 能重录吗？", "正式题一般不能重录，以 Kira 页面上的说明为准；练习题通常可以反复试。"], ["Kira 题目能提前知道吗？", "不能。各校题库每年都在扩充，同一题型会换说法出现，所以要练的是临场组织能力。"], ["樱答的 Kira 题是原题吗？", "不是。樱答按公开面经和 Kira 官方说明整理题型规律，用自己的话改写。"]] },
  "en": {
    t: "Yingda (樱答) — AI English interview practice for Chinese students | Cherry Pick", kw: "Yingda,AI interview practice,mock interview,Kira interview practice,English interview,Chinese students,Cherry Pick",
    d: "Yingda (樱答) by Cherry Pick is an AI mock-interview coach for Chinese students: master's admission interviews (Kira video and live interviews) and job interviews abroad. Timed answers, scoring, follow-up questions and better phrasing.",
    h1: "Yingda: AI English interview practice", lead: "Yingda (Chinese name 樱答) is an AI interview coach made by Cherry Pick for Chinese students preparing for English interviews. The interface is in Chinese; questions and answers are in English.",
    secs: [["What it does", ["Admission interviews for master's programs in Hong Kong, Singapore, the UK, the US and Canada: Kira-style timed video questions and live interviews with follow-ups.", "Job interviews: behavioral (STAR) questions, role-specific question banks, and custom questions from a pasted job description.", "Upload a resume to get custom questions, outlines and a one-page interview cheat sheet."]],
      ["Principles", ["Practice only: no live help during real interviews and no ghost-writing of applications.", "Question banks are written in our own words from public interview patterns, not copied from schools or companies."]]],
    faq: [["Is Yingda free?", "Sign-up is free with a trial. Monthly plans start at 49 RMB."], ["Where can I use it?", "In any browser at mianshi.cherrypick.cc, in China and abroad."]] },
};
function ypTopic(url, k) {
  const T = YP_TOPICS[k], o = "https://" + url.host;
  const body = `<section class="wrap pagehead"><p class="crumb"><a href="/">樱答</a> / ${H(T.h1)}</p><h1>${H(T.h1)}</h1><p class="lead">${H(T.lead)}</p><p><a class="btn btn-cherry" href="/app#/signup">${k === "en" ? "Start practising" : "免费开始练习"}</a></p></section>
${T.secs.map(([h, ps]) => `<section class="wrap band"><h2 class="h2">${H(h)}</h2><ul class="laws">${ps.map((x) => `<li>${H(x)}</li>`).join("")}</ul></section>`).join("")}
<section class="wrap band"><h2 class="h2">${k === "en" ? "FAQ" : "常见问题"}</h2><dl class="faq">${T.faq.map(([q, a]) => `<dt>${H(q)}</dt><dd>${H(a)}</dd>`).join("")}</dl></section>
<section class="wrap band"><h2 class="h2">${k === "en" ? "More" : "相关页面"}</h2><ul class="laws">${Object.entries(YP_TOPICS).filter(([x]) => x !== k).map(([x, t]) => `<li><a href="/${x}">${H(t.h1)}</a></li>`).join("")}<li><a href="/liuxue">留学面题库</a> · <a href="/qiuzhi">求职面题库</a> · <a href="https://kouyu.cherrypick.cc/">樱说：AI 英语口语陪练</a></li></ul></section>`;
  const ld = [ORG_LD(url), { "@context": "https://schema.org", "@type": "WebPage", name: T.h1, url: o + "/" + k, description: T.d, inLanguage: k === "en" ? "en" : "zh-CN", isPartOf: { "@type": "WebSite", name: "樱答 Yingda", url: o + "/" } },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: T.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }];
  return ypPage(url, { title: T.t, desc: T.d, path: "/" + k, body, active: "", ld, kw: T.kw, lang: k === "en" ? "en" : "zh-CN" });
}
