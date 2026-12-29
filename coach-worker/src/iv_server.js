// ===== 面试冲刺站（mianshi.cherrypick.cc）=====
// 码：interview(IV-) 冲刺卡 14 天；ivseason(IVS-) 春招季卡 90 天、限席位；ivtrial(IVT-) 体验 1 次
// 只陪练，不陪考：不做面试中的实时辅助
const IV_KINDS = ["interview", "ivseason", "ivtrial", "apply", "aptrial", "ypap30", "ypjob30", "ypap90", "ypjob90", "ypall90", "ypall30"]; // yp* = 樱答会员码，只能兑换到账号
const IV_MODEL = "gemini-3.5-flash-lite"; // 实测中文比 flash-lite-latest 稳；不可用时自动退回
const lines = (t) => { const o = {}; for (const l of String(t).split(/\r?\n/)) { const m = l.match(/^[\s*#-]*([A-Z]+\d?)\**\s*[:：]\s*(.*)$/); if (m && !(m[1] in o)) o[m[1]] = m[2].replace(/\*+$/, "").trim(); } return o; };
const zh = (x, n) => s(x, n).replace(/\\u(?![0-9a-fA-F]{4})/g, "").replace(/[\uFFFD\u2022]+/g, "");
const DEFAULT_SEASON = { name: "春招季卡", seats: 50 };
const IV_BUY = { zh: "小红书搜「Cherry Pick」，在主页「服务」里购买，付款后会私信发你兑换码", en: "Buy under \"Services\" on our Xiaohongshu profile (Cherry Pick). We send your code by direct message after payment." };
const JOB_LIMIT = { ivtrial: 1, interview: 30, ivseason: 30, aptrial: 1, apply: 30 };

// 评分要点：k, 中文名, 英文名, 中文说明, 英文说明, 例句
const RUB = {
  intro: { src: ["依据：美国大学职业中心常用的「现在—过去—未来」自我介绍结构", "Based on: the present–past–future structure taught by US career centers"],
    items: [["present", "现在", "Present", "你是谁、在读什么", "who you are and what you study", "I'm a senior studying data science at NYU."],
      ["past", "过去", "Past", "1-2 段相关经历", "1-2 relevant experiences", "Last summer I interned at a bank, where I built dashboards for the risk team."],
      ["future", "未来", "Future", "为什么想做这个岗位", "why you want this role", "That's why I'm excited about this analyst role."],
      ["fit", "匹配", "Fit", "落到你能为岗位带来什么", "what you bring to the team", "I can bring strong SQL skills and real business experience to your team."]] },
  star: { src: ["依据：美国大学职业中心通用的 STAR 行为面试回答法", "Based on: the STAR method used by US university career centers"],
    items: [["s", "S 情境", "S Situation", "什么时候、在哪、什么背景", "when, where, the context", "Last spring, in my marketing class group project, one teammate stopped replying."],
      ["t", "T 任务", "T Task", "你要解决什么", "what you had to solve", "As the team lead, I needed to get us back on schedule."],
      ["a", "A 行动", "A Action", "你本人具体做了什么", "what YOU did, step by step", "I set up a quick call, split the tasks again, and took over the data analysis myself."],
      ["r", "R 结果", "R Result", "结果和数字、学到什么", "the result, numbers, what you learned", "We submitted on time and got an A, and I learned to check in with teammates early."]] },
  fair: { src: ["依据：美国大学职业中心的 Career Fair 30 秒自我介绍建议", "Based on: US career-center advice for 30-second career fair pitches"],
    items: [["who", "身份", "Who", "名字、学校、专业、年级", "name, school, major, year", "Hi, I'm Kevin, a junior in computer science at Purdue."],
      ["hook", "亮点", "Hook", "一个具体的经历或技能", "one specific experience or skill", "I recently built an app that over 200 students used."],
      ["role", "目标", "Goal", "想找的岗位方向", "the role you're looking for", "I'm looking for a software engineering internship this summer."],
      ["ask", "收尾", "Ask", "主动提问或要联系方式", "a question or next step", "Could you tell me what your interns usually work on?"]] },
  spons: { src: ["依据：华盛顿大学职业中心 2026《sponsorship 怎么讲》。只练英文表达，不是移民建议", "Based on: UW Career Center (2026) on pitching sponsorship. Language practice only, not immigration advice"],
    items: [["status", "身份", "Status", "先说现在能合法工作（如 F-1 OPT / STEM OPT 最长 36 个月）", "start with your current work authorization (e.g. OPT / STEM OPT up to 36 months)", "I'm on an F-1 visa and eligible for OPT, plus a STEM extension, so I can work for up to three years without sponsorship."],
      ["direct", "直接", "Direct", "如实回答将来需要担保，不绕弯", "answer honestly that you will need sponsorship later", "Yes, I would need H-1B sponsorship in the future."],
      ["biz", "商业", "Business", "把担保讲成常见、可控的商业决定", "frame sponsorship as a normal, manageable business decision", "Many companies in this field sponsor regularly, and the process is handled by an immigration attorney."],
      ["value", "价值", "Value", "落回你能给岗位带来的价值", "bring it back to the value you add", "What I'd really like to focus on is how my analytics experience can help your team from day one."]] },
  gen: { src: ["参考：美国大学职业中心常用的回答结构（先答结论 → 具体例子 → 结果 → 联系岗位）", "Based on: the answer structure US career centers teach (answer first → example → result → link to the role)"],
    items: [["point", "结论", "Point", "第一句直接回答问题", "answer the question in your first sentence", "I'm drawn to this role because I love turning messy data into decisions."],
      ["example", "例子", "Example", "一个你亲身经历的具体例子", "one specific example from your own experience", "For example, in my internship I cleaned 3 years of sales data for the marketing team."],
      ["result", "结果", "Result", "结果、数字或影响", "the result, a number or impact", "That analysis helped them cut ad spend by 15 percent."],
      ["fit", "岗位", "Fit", "联系到这个岗位或公司", "link it to this role or company", "That's exactly the kind of work your growth team does, so I'd ramp up quickly."]] },
};
const SCN = {
  intro: { t: ["自我介绍", "Tell me about yourself"], secs: 90, prep: 30, rub: "intro",
    questions: [["Tell me about yourself.", "介绍一下你自己。"], ["Walk me through your background.", "讲讲你的经历。"]] },
  star: { t: ["行为面试 STAR", "Behavioral (STAR)"], secs: 120, prep: 30, rub: "star",
    questions: [["Tell me about a time you had a conflict with a teammate. How did you handle it?", "讲一次你和队友有冲突的经历，你怎么处理的？"],
      ["Tell me about a time you failed. What did you learn?", "讲一次你失败的经历，你学到了什么？"],
      ["Tell me about a time you showed leadership.", "讲一次你展现领导力的经历。"],
      ["Tell me about a time you worked under a tight deadline.", "讲一次你在很紧的截止时间下工作的经历。"]] },
  fair: { t: ["Career Fair 30 秒", "30-second pitch"], secs: 30, prep: 15, rub: "fair",
    questions: [["Hi, thanks for stopping by! Tell me a bit about yourself.", "你好，谢谢过来！简单介绍一下你自己。"], ["So, what kind of role are you looking for?", "你在找什么样的岗位？"]] },
  spons: { t: ["30 秒讲清 sponsorship", "Sponsorship in 30 seconds"], secs: 30, prep: 20, rub: "spons",
    questions: [["Will you now or in the future require sponsorship for employment visa status?", "你现在或将来需要工作签证担保吗？"],
      ["Are you legally authorized to work in the United States?", "你有在美国合法工作的身份吗？"],
      ["We usually don't sponsor for this role. How do you see that working?", "这个岗位我们一般不担保，你怎么看？"]] },
};
// 4 个岗位方向的高频题（静态，不耗 AI 额度）。b=行为题(STAR)，g=一般题
const TRACKS = {
  mkt: { t: ["市场 / 运营", "Marketing / Ops"], qs: [
    ["Why are you interested in marketing?", "你为什么对市场营销感兴趣？", "g"],
    ["Tell me about a campaign or project you ran. How did you measure success?", "讲一个你做过的推广或项目，你怎么衡量成效？", "b"],
    ["How would you grow our social media following among college students?", "你会怎么在大学生中增长我们的社媒粉丝？", "g"],
    ["Tell me about a time you used data to make a decision.", "讲一次你用数据做决定的经历。", "b"],
    ["Describe a time you had to juggle several deadlines at once.", "讲一次你同时应付好几个截止日期的经历。", "b"],
    ["What's a brand whose marketing you admire, and why?", "你欣赏哪个品牌的营销？为什么？", "g"],
    ["Tell me about a time you worked with a difficult stakeholder.", "讲一次你和难沟通的合作方共事的经历。", "b"],
    ["How do you stay up to date with marketing trends?", "你怎么跟上营销趋势？", "g"]] },
  fin: { t: ["金融 / 会计", "Finance / Accounting"], qs: [
    ["Why are you interested in finance?", "你为什么对金融感兴趣？", "g"],
    ["Walk me through the three financial statements.", "讲讲三张财务报表。", "g"],
    ["Tell me about a time you found an error in a set of numbers.", "讲一次你发现数字出错的经历。", "b"],
    ["How would you value a company?", "你会怎么给一家公司估值？", "g"],
    ["Tell me about a time your attention to detail made a difference.", "讲一次你的细心起了作用的经历。", "b"],
    ["What's a recent market story you followed, and why does it matter?", "最近你关注的一条市场新闻是什么？为什么重要？", "g"],
    ["Tell me about a time you worked under pressure.", "讲一次你在压力下工作的经历。", "b"],
    ["Where do you see yourself in five years?", "你五年后想做什么？", "g"]] },
  data: { t: ["数据分析 / 数据科学", "Data Analytics / Science"], qs: [
    ["Walk me through a data project you're proud of.", "讲一个你最得意的数据项目。", "b"],
    ["How would you explain a technical finding to a non-technical manager?", "你会怎么向不懂技术的经理解释一个分析结论？", "g"],
    ["Tell me about a time your analysis changed a decision.", "讲一次你的分析改变了决定的经历。", "b"],
    ["How do you handle missing or messy data?", "你怎么处理缺失或混乱的数据？", "g"],
    ["A key metric dropped 20% last week. How would you investigate?", "一个关键指标上周掉了 20%，你会怎么排查？", "g"],
    ["Tell me about a time you had to learn a new tool quickly.", "讲一次你快速学会新工具的经历。", "b"],
    ["How do you choose the right metric to measure success?", "你怎么选衡量成功的指标？", "g"],
    ["Tell me about a time you disagreed with a teammate about an approach.", "讲一次你和队友在方法上意见不同的经历。", "b"]] },
  swe: { t: ["软件开发（行为题和项目讲解）", "Software Eng. (behavioral & projects)"], qs: [
    ["Walk me through a project on your resume.", "讲讲你简历上的一个项目。", "b"],
    ["Tell me about the hardest bug you've fixed.", "讲讲你修过最难的一个 bug。", "b"],
    ["Tell me about a time you got critical feedback in a code review.", "讲一次你在 code review 里收到尖锐意见的经历。", "b"],
    ["How do you balance shipping fast with writing clean code?", "你怎么平衡快速上线和写干净的代码？", "g"],
    ["Tell me about a time the requirements were unclear.", "讲一次需求不清楚时你怎么做的经历。", "b"],
    ["Why do you want to work here as a software engineer?", "你为什么想来这里做软件工程师？", "g"],
    ["Tell me about a time you learned a new technology quickly.", "讲一次你快速学会新技术的经历。", "b"],
    ["Explain a technical part of your project as if I'm not an engineer.", "把你项目里的一个技术点讲给不懂技术的人听。", "g"]] },
};

// ===== 留学申请面试（港 / 新 / 美 / 英 / 加 硕士）=====
// 码：apply(AP-) 29.9 元 / 14 天；aptrial(APT-) 体验：1 个申请项目 + 1 次 Kira 全真模拟（5 题）
// 题库：根据公开面经里的「题型规律」自己改写，不是任何学校的原题；不代写简历和文书
const AP_KINDS = ["apply", "aptrial"];
const isAP = (k) => AP_KINDS.includes(k);
const AP_RUNS_TRIAL = 5;
const AP_SC = "('ap','prog','fu','bka')"; // 留学面的题，用来分开统计两条线的体验次数
const runsSQL = (ap) => "SELECT COUNT(*) AS n FROM iv_runs WHERE code=? AND round=1 AND sc " + (ap ? "IN " : "NOT IN ") + AP_SC;
const jobsSQL = (ap, live) => "SELECT COUNT(*) AS n FROM iv_jobs WHERE code=?" + (live ? " AND del=0" : "") + " AND data " + (ap ? "" : "NOT ") + "LIKE '{\"ap\":true%'";
// 地区：名称、英文地名、Kira 默认准备/作答秒数、常见面试形式（自己整理，以学校邮件为准）
const AP_REG = {
  hk: { t: ["香港", "Hong Kong"], place: "Hong Kong", kp: 30, ks: 60,
    f: ["常见 3 种：① Kira / 录屏机面：随机 3-5 题，每题准备约 30 秒、作答 60-90 秒，大多只能录一次；② AI 对话面试：题目只用语音播报，几乎没有准备时间，还会根据你的回答追问；③ Zoom 真人单面或群面：先 1 分钟自我介绍，再围绕你的经历、作品集追问。部分教育类项目会先读一小段材料再讨论。",
      "Three common formats: (1) Kira / recorded video: 3-5 random questions, about 30s to prepare and 60-90s to answer, usually one take; (2) AI conversation interviews: questions are spoken only, almost no prep time, with follow-ups based on your answers; (3) Zoom one-on-one or group interviews: a 1-minute intro, then follow-ups on your experience or portfolio. Some education programs ask you to read a short text and discuss it."] },
  sg: { t: ["新加坡", "Singapore"], place: "Singapore", kp: 30, ks: 60,
    f: ["多为 Zoom 真人面（单面或小组），气氛像聊天，但会追问得很深：简历和文书里的每段经历、是否打算毕业后留在新加坡、对本专业热点问题的看法。",
      "Mostly Zoom interviews (one-on-one or small groups). It feels like a chat, but the follow-ups go deep: every experience on your CV and statement, whether you plan to stay in Singapore, and your view on current issues in your field."] },
  us: { t: ["美国", "US"], place: "the US", kp: 30, ks: 60,
    f: ["① Kira 机面：3-5 题，准备 10-30 秒，作答约 60 秒；② 学校自己的录屏系统：有的准备 60 秒、作答 60 秒，有的只播音频、作答更长；③ Video essay：自己录 1-2 分钟讲动机；④ 招生官或校友面试（受邀才有）。",
      "(1) Kira: 3-5 questions, 10-30s to prepare, about 60s to answer; (2) the school's own video system: some give 60s + 60s, some play audio only with longer answers; (3) video essays: record 1-2 minutes on your motivation; (4) admissions or alumni interviews (by invitation)."] },
  uk: { t: ["英国", "UK"], place: "the UK", kp: 10, ks: 60,
    f: ["大多数授课型硕士不面试。会面试的多是部分商学院和名校项目（如部分顶尖商学院、LSE 部分项目、牛津剑桥），形式可能是限时写作 + 录屏回答，准备时间很短（几秒到 30 秒）。",
      "Most taught master's programs don't interview. Those that do are mainly some business schools and top programs (e.g. some leading business schools, some LSE programs, Oxford and Cambridge). Expect a timed writing task plus recorded answers with very short prep (a few seconds to 30s)."] },
  ca: { t: ["加拿大", "Canada"], place: "Canada", kp: 30, ks: 60,
    f: ["多数授课型硕士不面试。商科硕士（金融、管理分析、市场研究等）常用 Kira 机面；研究型硕士一般是和导师或招生委员会的 Zoom 面谈，重点问研究兴趣和经历。",
      "Most course-based master's programs don't interview. Business master's (finance, analytics, marketing research and similar) often use Kira; research master's usually have a Zoom talk with a supervisor or committee about your research interests and experience."] },
};
// 评分要点：k, 中文名, 英文名, 中文说明, 英文说明, 例句
const AP_RUB = {
  apintro: { src: ["参考：商学院和研究生招生官常给的自我介绍建议（背景 → 亮点 → 动机），面经里也常要求控制在 1 分钟", "Based on: common admissions advice for interview intros (background → highlight → motivation), usually kept to about 1 minute"],
    items: [["now", "现在", "Now", "你是谁、本科学校和专业", "who you are: school and major", "I'm a senior majoring in economics at Shandong University."],
      ["acad", "学术", "Academics", "1 个和项目相关的课程或研究亮点", "one course or research highlight linked to the program", "My thesis used survey data to study how livestream shopping changes young consumers' choices."],
      ["exp", "经历", "Experience", "1 段最相关的实习或项目：你做了什么、结果如何", "your most relevant internship or project: what you did and the result", "At a consumer brand internship, I analysed 3,000 reviews, and the team used my findings to redesign a product page."],
      ["goal", "目标", "Goal", "为什么读这个项目、之后想做什么", "why this program and what you want to do next", "That's why I'm applying: I want rigorous analytics training to work in brand strategy."]] },
  why: { src: ["参考：GMAC 和多所研究生院对「Why this program」的通用建议：具体胜过空泛，讲清匹配和目标", "Based on: GMAC and graduate-school advice on “Why this program”: be specific, show fit and a clear goal"],
    items: [["prog", "项目", "Program", "说出项目的 1-2 个具体点（课程、方向、实践项目、教授研究）", "1-2 specific features: a course, track, practicum or faculty research", "I'm especially drawn to the Consumer Insights course and the industry consulting project."],
      ["fit", "匹配", "Fit", "你的经历为什么适合这些点", "why your background fits those features", "My market research internship gave me the basics, but I need more rigorous training in experiments."],
      ["goal", "目标", "Goal", "读完想做什么，具体到行业或岗位", "a specific goal after graduating", "After graduating, I hope to work as a consumer insights analyst for a global brand in Asia."],
      ["give", "贡献", "Contribution", "你能给同学和项目带来什么", "what you would bring to classmates", "I can also bring a view of China's fast-moving e-commerce market to class discussions."]] },
  acad: { src: ["参考：港新教授面试里常见的「对专业问题的看法」题：考思考过程，没有标准答案", "Based on: the “what do you think about…” questions common in faculty interviews: they test how you think, not a set answer"],
    items: [["view", "观点", "Position", "第一句直接给出你的看法", "state your view in the first sentence", "I think AI will change journalism, but it won't replace reporters."],
      ["why", "理由", "Reasoning", "1-2 个有逻辑的理由", "one or two clear reasons", "Machines can summarise facts, but they can't build trust with sources."],
      ["ex", "例子", "Example", "一个具体例子、数据或你自己的经历", "a concrete example, a number or your own experience", "In my internship, AI drafted our news briefs, but every story still needed a reporter to check it."],
      ["link", "联系", "Link", "联系到你想读的项目或将来的方向", "link it to the program or your plans", "That's exactly why I want to take the data journalism track in your program."]] },
  curve: { src: ["参考：面经里常见的「脑洞题」（用动物形容自己、和谁吃饭等），考临场反应和表达，不考标准答案", "Based on: the curveball questions common in recent interviews. They test how you react and express yourself"],
    items: [["ans", "回答", "Answer", "直接回答，不要愣住", "answer straight away; don't freeze", "I'd choose an octopus."],
      ["why", "理由", "Why", "一个有意思的理由", "one interesting reason", "It can handle several things at once and adapts to any environment."],
      ["self", "联系自己", "About you", "联系到你的性格或一段经历", "link it to your personality or an experience", "That's like me: on my exchange semester I adapted fast and juggled three projects."]] },
  ask: { src: ["参考：招生官对「你有问题问我们吗」的建议：问官网查不到、和你目标相关的问题", "Based on: admissions advice for “Any questions for us?”: ask something you can't find online and that matters to your goals"],
    items: [["q", "好问题", "A real question", "问一个官网查不到的具体问题", "ask something specific you can't find on the website", "How do students usually choose between the thesis and the consulting project?"],
      ["why", "原因", "Why you ask", "一句话说明你为什么关心", "say why you care", "I'm asking because I'd love to work on a real company project."],
      ["close", "收尾", "Close", "简短致谢", "close politely", "Thank you, that's really helpful."]] },
};
AP_RUB.tech = { src: ["参考：工程和数据类面试官对「讲项目 / 讲概念」的常见要求：讲清问题、你的做法、取舍和结果", "Based on: what technical interviewers expect when you explain a project or concept: problem, your approach, trade-offs, result"],
  items: [["prob", "问题", "Problem", "一句话说清要解决什么问题", "state the problem in one sentence", "We needed to cut the app's load time, which was over 6 seconds."],
    ["how", "做法", "Approach", "你本人用的方法或原理，讲给外行也能懂", "your approach, simple enough for a non-expert", "I profiled the requests and found the images were loaded one by one, so I added caching and lazy loading."],
    ["why", "取舍", "Trade-off", "为什么这样选，放弃了什么", "why this choice, and what you gave up", "A CDN was faster, but caching was free and good enough for our traffic."],
    ["res", "结果", "Result", "数字结果或局限", "a number, or the limits", "Load time dropped to under 2 seconds, though the first visit is still slow."]] };
AP_RUB.case = { src: ["参考：咨询和商业分析面试常用的案例回答方式：先澄清，再拆结构，给出数字和建议", "Based on: how consulting and analytics interviews expect cases: clarify, structure, numbers, recommendation"],
  items: [["clar", "澄清", "Clarify", "先确认目标、范围或关键假设", "confirm the goal, scope or key assumptions", "Before I start, are we looking at all stores or only the US ones?"],
    ["str", "结构", "Structure", "把问题拆成 2–4 块，说出顺序", "break it into 2-4 parts and say the order", "I'd split profit into revenue and costs, and start with revenue since costs were flat."],
    ["num", "数字", "Numbers", "用到数字、假设或估算", "use numbers, assumptions or estimates", "If 4 million people live there and 30% drink coffee daily, that's about 1.2 million cups."],
    ["rec", "建议", "Recommendation", "给出明确结论和下一步", "give a clear answer and next step", "So I'd recommend a pilot in two cities first, and track repeat purchases."]] };
const AP_RUBOF = { i: "apintro", w: "why", b: "star", o: "acad", g: "acad", c: "curve", a: "ask" };
// 自建题库：[英文, 中文, 类型]。{P} = 地区英文名，{PZ} = 中文名
const AP_FIELDS = {
  gen: { t: ["通用必考", "Common"], qs: [
    ["Please introduce yourself in about one minute.", "请用一分钟左右介绍你自己。", "i"],
    ["Why do you want to study this program?", "你为什么想读这个项目？", "w"],
    ["Why do you want to study in {P}?", "你为什么想去{PZ}读书？", "w"],
    ["Why a master's now, rather than working for a few years first?", "为什么现在读研，而不是先工作几年？", "w"],
    ["What are your career plans after graduation?", "毕业后你的职业规划是什么？", "w"],
    ["Which other schools have you applied to, and how will you decide?", "你还申请了哪些学校？你会怎么选？", "o"],
    ["Tell me about the achievement you're most proud of so far.", "讲讲你目前最骄傲的一件事。", "b"],
    ["Tell me about a time a team project didn't go well. What did you do?", "讲一次团队合作不顺利的经历，你做了什么？", "b"],
    ["Tell me about a setback or a low grade, and what you did next.", "讲一次挫折或低分的经历，之后你怎么做的？", "b"],
    ["What's your biggest strength, and one weakness you're working on?", "你最大的优点是什么？正在改进的一个缺点是什么？", "o"],
    ["What would you contribute to your classmates?", "你能给同学们带来什么？", "w"],
    ["Tell us something about you that isn't on your resume.", "讲一件你简历上没有的事。", "c"],
    ["If you had to describe yourself as an animal, which one and why?", "如果用一种动物形容你自己，会是什么？为什么？", "c"],
    ["What's a book, film or podcast that changed how you think?", "哪本书、电影或播客改变了你的想法？", "c"],
    ["Do you have any questions for us?", "你有什么问题想问我们吗？", "a"]] },
  biz: { t: ["商科（金融 / 商业分析 / 管理 / 市场 / 会计）", "Business (finance, analytics, management, marketing, accounting)"], qs: [
    ["Why did you choose this area of business? What first got you interested?", "你为什么选这个商科方向？最初是什么让你感兴趣？", "w"],
    ["How could changes in population or lifestyle affect a company's strategy?", "人口结构或生活方式的变化，会怎样影响企业战略？", "o"],
    ["Pick a brand you like. How does it understand what its customers need?", "选一个你喜欢的品牌，它是怎么了解顾客需求的？", "o"],
    ["What should an international brand watch out for when entering the Chinese market?", "国际品牌进入中国市场要注意什么？", "o"],
    ["How is short-video marketing different from traditional advertising?", "短视频营销和传统广告有什么不同？", "o"],
    ["Tell me about a time you used data to make a recommendation.", "讲一次你用数据给出建议的经历。", "b"],
    ["Describe a time you led a group without being the official leader.", "讲一次你没有职位、却带动了团队的经历。", "b"],
    ["What's a recent business or market news story you followed, and why does it matter?", "最近你关注的一条商业或市场新闻是什么？为什么重要？", "o"],
    ["Tell me about a time you worked with people from a different culture.", "讲一次你和不同文化背景的人合作的经历。", "b"],
    ["How will AI change the job you want after graduation?", "你觉得 AI 会怎样改变你毕业后想做的工作？", "o"],
    ["Describe a challenge during an internship and how you dealt with it.", "讲一次实习中遇到的挑战，你怎么解决的。", "b"]] },
  media: { t: ["传媒与社科", "Media & Social Sciences"], qs: [
    ["What do you hope this program will give you?", "你希望这个项目带给你什么？", "w"],
    ["What do you see as the biggest concern in today's digital media world?", "你觉得当下数字媒体世界最大的隐患是什么？", "o"],
    ["What are the downsides of AI for journalism or content creation?", "AI 对新闻或内容创作有哪些负面影响？", "o"],
    ["Walk us through one piece of work in your portfolio.", "讲讲你作品集里的一个作品。", "b"],
    ["Pick a social media campaign you admire and explain why it worked.", "选一个你欣赏的社媒传播案例，讲讲它为什么成功。", "o"],
    ["How do platforms like TikTok change the way young people get news?", "TikTok 这类平台怎样改变了年轻人获取新闻的方式？", "o"],
    ["Should platforms be responsible for misinformation?", "平台应该为虚假信息负责吗？", "o"],
    ["Which director, writer or creator has influenced you, and how?", "哪位导演、作者或创作者影响了你？怎么影响的？", "o"],
    ["Tell me about a time you explained a complex idea to a general audience.", "讲一次你把复杂内容讲给普通人听的经历。", "b"],
    ["Pick a social issue you care about. How would you study it?", "选一个你关心的社会问题，你会怎么研究它？", "o"]] },
  edu: { t: ["教育", "Education"], qs: [
    ["Why do you want to study education, especially coming from another field?", "你为什么想读教育？如果是跨专业，为什么转过来？", "w"],
    ["How can educational resources be shared more fairly?", "怎样让教育资源分配得更公平？", "o"],
    ["How would you use a learning theory you know, such as constructivism, in a real class?", "你会怎样把一个教育理论（比如建构主义）用到真实课堂里？", "o"],
    ["Tell me about a teaching or tutoring experience that taught you something.", "讲一段让你有收获的教学或家教经历。", "b"],
    ["Describe a student who was hard to teach and what you did.", "讲一个很难教的学生，你是怎么做的。", "b"],
    ["Should AI tools like ChatGPT be allowed in classrooms?", "ChatGPT 这类 AI 工具应该进课堂吗？", "o"],
    ["In your view, what makes a good teacher?", "你认为好老师是什么样的？", "o"],
    ["How is education in China different from education in {P}?", "中国和{PZ}的教育有什么不同？", "o"],
    ["How should schools support students' mental health?", "学校应该怎样支持学生的心理健康？", "o"],
    ["Which courses in this program interest you most, and how do they connect to your experience?", "项目里你最感兴趣的是哪几门课？和你的经历有什么联系？", "w"]] },
  stem: { t: ["理工（计算机 / 工程 / 数据）", "STEM (CS, engineering, data)"], qs: [
    ["Walk us through a project on your resume. What was your role?", "讲讲你简历上的一个项目，你负责什么？", "b"],
    ["Explain one technical part of your project to someone without a technical background.", "把项目里的一个技术点讲给不懂技术的人听。", "o"],
    ["What was the hardest problem in your project, and how did you solve it?", "你项目里最难的问题是什么？怎么解决的？", "b"],
    ["Tell us about something interesting you read or researched recently.", "讲一件你最近读到或研究过的有意思的事。", "o"],
    ["Which research area or lab in our department interests you, and why?", "我们系哪个研究方向或实验室让你感兴趣？为什么？", "w"],
    ["How do you think AI will change your field in the next five years?", "你觉得未来五年 AI 会怎样改变你的领域？", "o"],
    ["Tell me about a time an experiment or your code didn't work as expected.", "讲一次实验或代码没按预期运行的经历。", "b"],
    ["What are the ethical risks of the technology you want to work on?", "你想做的技术有哪些伦理风险？", "o"],
    ["Describe how you learned a new tool or programming language quickly.", "讲一次你快速学会新工具或编程语言的经历。", "b"],
    ["Do you plan to do a PhD or go into industry after this degree?", "读完后你打算读博还是去工作？", "w"]] },
};
const apQ = (q, reg) => { const R = AP_REG[reg] || AP_REG.hk; return [q[0].split("{P}").join(R.place), q[1].split("{PZ}").join(R.t[0]), q[2]]; };
const apSecs = (ty, mode, reg) => mode === "kira" ? (AP_REG[reg] || AP_REG.hk).ks : ty === "b" ? 120 : ty === "c" || ty === "a" ? 60 : 90;
const apPrep = (mode, reg) => mode === "kira" ? (AP_REG[reg] || AP_REG.hk).kp : 5;

// 直接调用 Gemini（可带 PDF / 图片），返回纯文本
async function gemParts(env, parts, temp = 0.4) {
  if (!env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY missing");
  const body = JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { temperature: temp } });
  let last = 0;
  for (const m of [IV_MODEL, "gemini-flash-lite-latest"]) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
        method: "POST", headers: { "x-goog-api-key": env.GEMINI_API_KEY, "content-type": "application/json" }, body, signal: AbortSignal.timeout(40000),
      });
      last = r.status;
      if (!r.ok) continue;
      const j = await r.json();
      const text = (j.candidates?.[0]?.content?.parts || []).map((x) => x.text || "").join("").trim();
      if (text) return text;
    } catch (e) { last = last || 1; }
  }
  if (last === 429) { const e = new Error("今天大家练得太多，AI 免费额度暂时用完了，过一会儿或明天再来"); e.status = 429; throw e; }
  throw new Error("AI 服务暂时出错（" + last + "），稍后再试");
}

const ALLRUB = { ...RUB, ...AP_RUB };
const rubOut = (k) => ({ src: ALLRUB[k].src, items: ALLRUB[k].items.map(([k2, l, le, d, de, e]) => ({ k: k2, l, le, d, de, e })) });
const L = (lang, zhT, enT) => (lang === "en" ? enT : zhT);

async function seasonInfo(env) {
  const c = { ...DEFAULT_SEASON, ...(await getSetting(env, "ivseason", {})) };
  const now = Date.now();
  const used = await env.DB.prepare("SELECT COUNT(*) AS n FROM codes WHERE kind='ivseason' AND disabled=0 AND exp>?").bind(now).first(); // 已激活
  const made = await env.DB.prepare("SELECT COUNT(*) AS n FROM codes WHERE kind='ivseason' AND disabled=0 AND (exp=0 OR exp>?)").bind(now).first(); // 已生成（含未激活）
  return { name: c.name, seats: c.seats, taken: used.n, left: Math.max(0, c.seats - used.n), made: made.n };
}
async function ivInfo(env) {
  const se = await seasonInfo(env);
  return { plans: { sprint: { price: "29.9", days: 14 }, season: { price: "69", days: 90, seats: se.seats, left: se.left }, apply: { price: "29.9", days: 14 } }, buy: IV_BUY };
}

async function getJob(env, code, id) {
  const r = await env.DB.prepare("SELECT id, data FROM iv_jobs WHERE id=? AND code=? AND del=0").bind(+id || 0, code).first();
  return r ? { id: r.id, ...JSON.parse(r.data) } : null;
}
// 把一道题解析出来：题目、限时、评分要点、JD 能力
async function resolveQ(env, code, p) {
  const sc = s(p.sc, 10), qi = Math.max(0, +p.qi || 0);
  if (SCN[sc]) { const c = SCN[sc], q = c.questions[Math.min(qi, c.questions.length - 1)]; return { key: sc + ":" + qi, title: c.t, en: q[0], zh: q[1], secs: c.secs, prep: c.prep, rub: c.rub, skills: [] }; }
  if (sc === "track") { const t = TRACKS[s(p.track, 10)]; if (!t) return null; const q = t.qs[Math.min(qi, t.qs.length - 1)];
    return { key: "track:" + s(p.track, 10) + ":" + qi, title: t.t, en: q[0], zh: q[1], secs: q[2] === "b" ? 120 : 90, prep: 30, rub: q[2] === "b" ? "star" : "gen", skills: [] }; }
  if (sc === "job") { const j = await getJob(env, code, p.job); if (!j) return null; const q = j.qs[Math.min(qi, j.qs.length - 1)];
    return { key: "job:" + j.id + ":" + qi, title: [(j.company ? j.company + " · " : "") + j.role, (j.company ? j.company + " · " : "") + j.role], en: q.en, zh: q.zh, secs: q.t === "b" ? 120 : 90, prep: 30, rub: q.t === "b" ? "star" : "gen", skills: j.skills }; }
  // 樱答题库：sc=bka（留学面）/ bkj（求职面），fid=方向 id，qi=题号
  if (sc === "bka" || sc === "bkj" || sc === "bkk") { const F = ypField(s(p.fid, 20)); const line = sc === "bkj" ? "job" : "ap"; if (!F || F.line !== line) return null;
    const QS = sc === "bkk" ? (F.kq || []) : F.qs; if (!QS.length) return null; if (sc === "bkk") p = { ...p, mode: "kira" };
    const q = QS[Math.min(qi, QS.length - 1)], ty = YP_TY[line][q[2]] || YP_TY[line][line === "ap" ? "o" : "g"];
    const mode = line === "ap" ? (p.mode === "kira" ? "kira" : "live") : "", reg = AP_REG[s(p.reg, 4)] ? s(p.reg, 4) : "hk";
    const secs = line === "ap" && mode === "kira" ? AP_REG[reg].ks : ty[1];
    return { key: sc + ":" + F.id + ":" + qi, title: [F.name, F.en], en: q[0], zh: q[1], secs, prep: line === "ap" ? apPrep(mode, reg) : 30, rub: ty[0], skills: [], ap: line === "ap", mode: mode || undefined, reg, want: q[3], traps: F.traps, field: F.name }; }
  // 申请面试：题库题 / 我的申请项目题 / 追问题。mode=kira（限时、一次机会）或 live（真人面，可追问）
  const mode = p.mode === "kira" ? "kira" : "live", reg = AP_REG[s(p.reg, 4)] ? s(p.reg, 4) : "hk";
  if (sc === "ap") { const f = AP_FIELDS[s(p.field, 8)]; if (!f) return null; const q = apQ(f.qs[Math.min(qi, f.qs.length - 1)], reg);
    return { key: "ap:" + s(p.field, 8) + ":" + qi, title: f.t, en: q[0], zh: q[1], secs: apSecs(q[2], mode, reg), prep: apPrep(mode, reg), rub: AP_RUBOF[q[2]], skills: [], ap: true, mode, reg }; }
  if (sc === "prog") { const j = await getJob(env, code, p.job); if (!j || !j.ap) return null; const q = j.qs[Math.min(qi, j.qs.length - 1)], n = (j.school ? j.school + " · " : "") + j.program;
    return { key: "prog:" + j.id + ":" + qi, title: [n, n], en: q.en, zh: q.zh, secs: apSecs(q.t, mode, j.reg), prep: apPrep(mode, j.reg), rub: AP_RUBOF[q.t] || "acad", skills: j.skills, ap: true, mode, reg: j.reg, prog: j }; }
  if (sc === "fu") { const en = s(p.en, 300).trim(); if (en.length < 8) return null; const j = p.job ? await getJob(env, code, p.job) : null;
    return { key: "fu:" + en.slice(0, 40), title: ["面试官追问", "Follow-up"], en, zh: zh(p.zh, 200), secs: 90, prep: 5, rub: "acad", skills: j && j.ap ? j.skills : [], ap: true, mode: "live", reg: j && j.reg || reg, prog: j && j.ap ? j : null }; }
  return null;
}

// 新建申请项目：学校 + 项目 + 项目介绍 + 简历（文字或 PDF / 图片）→ 项目看重的 3 点 + 7 道题 + 每题练习提纲
// 简历原文不保存，只保存 AI 提炼的 4 条背景要点（用于之后生成提纲）
async function apAdd(env, p, code, q, now, lang) {
  const reg = AP_REG[s(p.reg, 4)] ? s(p.reg, 4) : "hk", field = AP_FIELDS[s(p.field, 8)] && s(p.field, 8) !== "gen" ? s(p.field, 8) : "";
  const school = s(p.school, 80).trim(), program = s(p.program, 120).trim(), desc = s(p.desc, 6000).trim(), cv = s(p.cv, 8000).trim();
  const file = String(p.file || ""), fmime = String(p.fmime || "").toLowerCase();
  if (!program && desc.length < 60) return err(L(lang, "请至少填写项目名称，或者粘贴一段项目介绍", "Enter the program name, or paste a program description."));
  if (file.length > 7e6) return err(L(lang, "简历文件太大了（上限约 5MB），可以改成粘贴文字", "That file is too large (max about 5MB). Paste the text instead."));
  const hasFile = file.length > 100 && /^(application\/pdf|image\/(jpeg|png|webp))$/.test(fmime);
  if (file.length > 100 && !hasFile) return err(L(lang, "简历只支持 PDF 或图片（JPG/PNG），Word 文档请先另存为 PDF，或直接粘贴文字", "Resume must be a PDF or an image (JPG/PNG). Save Word files as PDF, or paste the text."));
  const R = AP_REG[reg];
  const prompt =
`You help a Chinese student prepare for an English ADMISSION interview for a master's program in ${R.place}.
${school ? "School: " + school + "\n" : ""}${program ? "Program: " + program + "\n" : ""}${field ? "Field: " + AP_FIELDS[field].t[1] + "\n" : ""}Program description pasted by the student:
"""
${desc || "(not provided: use what is generally true of this kind of program, and do not invent specific course names)"}
"""
${hasFile ? "The student's resume is attached." : cv ? "The student's resume:\n\"\"\"\n" + cv + "\n\"\"\"" : "No resume was provided."}

Tasks:
1. Clean school and program names.
2. The 3 things this program clearly values. Each: a 1-4 word English label, a short Chinese label, and an EXACT short phrase copied from the program description that shows it (or "-").
3. BG1-BG4: four short English facts about the applicant that are useful in the interview (degree and major, key internships/projects/research with numbers, skills). Never include names, phone numbers, emails, addresses, ID numbers or birth dates. If no resume, write "-".
4. Seven questions an admissions interviewer for THIS program would ask THIS applicant:
Q1 a one-minute self-introduction prompt; Q2 why this program (name something specific about it if the description gives it); Q3 why this school and why study in ${R.place}; Q4 and Q5 follow-ups digging into two specific experiences on the resume (name them; if no resume, ask about a relevant project and a challenge); Q6 a field question linked to what the program values (an opinion or concept question, never a calculation); Q7 career plan and how this program fits it.
Each: English | natural Simplified Chinese | type letter (i=intro, w=motivation, b=behavioural story, o=opinion/knowledge).
5. For each question, a short answer OUTLINE for practice, NOT a script: 3 points in simple English, using the applicant's REAL experiences and specific things about the program. Never invent experiences; if something is missing, write "(add: ...)". Then one Chinese reminder.
Write Chinese as normal Simplified Chinese characters. Reply in EXACTLY this line format, nothing else (no JSON, no markdown):
SCHOOL: <school or ->
PROGRAM: <program name>
FOCUS1: <English label> | <中文> | <exact phrase or ->
FOCUS2: ...
FOCUS3: ...
BG1: <fact>
BG2: ...
BG3: ...
BG4: ...
Q1: <English question> | <中文> | <type>
O1: <point 1>; <point 2>; <point 3> | <中文提醒>
Q2: ...
O2: ...
(continue to Q7 and O7)`;
  const parts = hasFile ? [{ inline_data: { mime_type: fmime, data: file } }, { text: prompt }] : [{ text: prompt }];
  const o = lines(await gemParts(env, parts, 0.4));
  const sp = (x) => String(x || "").split("|").map((y) => y.trim());
  const skills = [1, 2, 3].map((i) => { const [en, z, ev] = sp(o["FOCUS" + i]); return { en: s(en, 40), zh: zh(z, 20), ev: ev && ev !== "-" ? s(ev, 120) : "" }; }).filter((x) => x.en);
  const qs = [1, 2, 3, 4, 5, 6, 7].map((i) => { const [en, z, ty] = sp(o["Q" + i]); const [pts, tip] = sp(o["O" + i]);
    return { en: s(en, 300), zh: zh(z, 200), t: /^[iwbo]$/.test((ty || "").toLowerCase()) ? ty.toLowerCase() : i === 1 ? "i" : i === 4 || i === 5 ? "b" : i === 6 ? "o" : "w",
      ol: { pts: String(pts || "").split(/;|；/).map((x) => s(x, 200).trim()).filter(Boolean).slice(0, 4), tip: zh(tip, 160) } }; }).filter((x) => x.en.length > 8);
  if (qs.length < 5) throw new Error(L(lang, "AI 这次没读懂，请再试一次；项目介绍可以只粘贴课程设置和培养目标部分", "The AI couldn't read that. Try again, or paste just the curriculum and program goals."));
  const bg = [1, 2, 3, 4].map((i) => s(o["BG" + i], 200).trim()).filter((x) => x && x !== "-");
  const job = { ap: true, reg, field, pid: s(p.pid, 40).replace(/[^a-z0-9-]/g, ""), school: school || (o.SCHOOL && o.SCHOOL !== "-" ? s(o.SCHOOL, 80) : ""), program: program || s(o.PROGRAM, 120) || "Master's program",
    date: /^\d{4}-\d{2}-\d{2}$/.test(p.date || "") ? p.date : "", skills, qs, bg, cv: !!(hasFile || cv), at: now };
  const ins = await env.DB.prepare("INSERT INTO iv_jobs (code, at, del, data) VALUES (?,?,0,?) RETURNING id").bind(code, now, JSON.stringify(job)).first();
  await addTurn(env, code);
  return json({ job: { id: ins.id, ...job }, left: q.left - 1 });
}

// 面试小抄：根据已保存的项目 / 岗位、AI 提炼的背景要点和定制题，整理成一页。存在 job.sheet，最多生成 3 次
async function sheetGen(env, p, code, lang) {
  const j = await getJob(env, code, p.id); if (!j) return err(L(lang, "没有这个项目或岗位", "Not found"));
  if (j.sheet && !(+p.re)) return json({ sheet: j.sheet, sheetN: j.sheetN || 1 });
  if ((j.sheetN || 0) >= 3) return err(L(lang, "这份小抄已经重新生成过 3 次了，可以直接打开现在这份", "This sheet has been regenerated 3 times already."));
  const ap = !!j.ap, R = ap ? (AP_REG[j.reg] || AP_REG.hk) : null;
  const target = ap ? `a master's program admission interview in ${R.place}. School: ${j.school || "-"}. Program: ${j.program}.` : `a job interview. Company: ${j.company || "-"}. Role: ${j.role}.`;
  const bg = (j.bg || []).length ? j.bg.map((x) => "- " + x).join("\n") : "(no resume given: write \"(add: ...)\" placeholders where personal facts are needed, never invent them)";
  const prompt =
`Make a one-page INTERVIEW CHEAT SHEET for a Chinese student preparing for ${target}
What they value most: ${j.skills.map((x) => x.en + (x.ev ? " (\"" + x.ev + "\")" : "")).join("; ") || "-"}
Applicant's background (from their resume):
${bg}
Interview questions they will practise:
${j.qs.map((q, i) => (i + 1) + ". " + q.en + (q.ol && q.ol.pts && q.ol.pts.length ? "  [outline: " + q.ol.pts.join(" / ") + "]" : "")).join("\n")}

Rules: short keyword-style English cues the student glances at, NOT full sentences to memorise. Use ONLY the real background above; where a fact is missing write "(add: ...)". Never invent numbers, employers or schools. Chinese must be normal Simplified Chinese.
Reply in EXACTLY this line format, nothing else (no JSON, no markdown):
PITCH: <cue 1>; <cue 2>; <cue 3>; <cue 4>   (a 60-second self-introduction: who I am, strongest experience with result, why this ${ap ? "program" : "role"}, goal)
WHY: <reason 1>; <reason 2>; <reason 3>   (specific to this ${ap ? "program and school" : "company and role"}, tied to the applicant)
STORY1: <2-6 word title> | <situation, one line> | <what I did, one line> | <result, with number if the background has one> | <中文：适合回答哪几题，如 第4、5题>
STORY2: ...
STORY3: ...
${j.qs.map((_, i) => "A" + (i + 1) + ": <cue 1>; <cue 2>; <cue 3> | <中文提醒，一句>").join("\n")}
ASK1: <a smart question to ask the interviewer at the end> | <中文>
ASK2: ...
ASK3: ...
PHRASES: <useful English phrase 1>; <2>; <3>; <4>; <5>
DONT: <中文：常见坑 1>; <2>; <3>`;
  const o = lines(await gemParts(env, [{ text: prompt }], 0.5));
  const sp = (x) => String(x || "").split("|").map((y) => y.trim());
  const li = (x, n, m = 200) => String(x || "").split(/;|；/).map((y) => s(y, m).trim()).filter((y) => y && y !== "-").slice(0, n);
  const sheet = {
    pitch: li(o.PITCH, 5), why: li(o.WHY, 4),
    stories: [1, 2, 3].map((i) => { const [t, si, a, r, use] = sp(o["STORY" + i]); return { t: s(t, 60), s: s(si, 220), a: s(a, 220), r: s(r, 220), use: zh(use, 60) }; }).filter((x) => x.t && x.a),
    qa: j.qs.map((_, i) => { const [pts, tip] = sp(o["A" + (i + 1)]); return { pts: li(pts, 4, 120), tip: zh(tip, 120) }; }),
    ask: [1, 2, 3].map((i) => { const [en, z] = sp(o["ASK" + i]); return { en: s(en, 220), zh: zh(z, 120) }; }).filter((x) => x.en.length > 8),
    phr: li(o.PHRASES, 6, 120), dont: li(o.DONT, 4, 120).map((x) => zh(x, 120)), at: Date.now(),
  };
  if (sheet.pitch.length < 2 || sheet.stories.length < 1 || sheet.ask.length < 1) throw new Error(L(lang, "AI 这次没整理好，请再试一次", "The AI couldn't build the sheet. Try again."));
  j.sheet = sheet; j.sheetN = (j.sheetN || 0) + 1; const { id, ...d } = j;
  await env.DB.prepare("UPDATE iv_jobs SET data=? WHERE id=? AND code=?").bind(JSON.stringify(d), id, code).run();
  return json({ sheet, sheetN: j.sheetN });
}

async function handleIV(env, path, p, code, q, now) {
  const lang = p.lang === "en" ? "en" : "zh";
  const LANG = lang === "en" ? "plain, friendly English" : "normal Simplified Chinese characters (never escape codes)";

  if (path === "/api/login") {
    const hist = (await env.DB.prepare("SELECT sc, round, score, at, data FROM iv_runs WHERE code=? ORDER BY at DESC LIMIT 200").bind(code).all()).results
      .map((r) => { const d = JSON.parse(r.data || "{}"); return { key: d.key || r.sc + ":" + (d.qi || 0), title: d.title || null, round: r.round, score: r.score, at: r.at }; });
    const jobs = (await env.DB.prepare("SELECT id, data FROM iv_jobs WHERE code=? AND del=0 ORDER BY id DESC").bind(code).all()).results.map((r) => ({ id: r.id, ...JSON.parse(r.data) }));
    const runs = await env.DB.prepare("SELECT COUNT(*) AS n FROM iv_runs WHERE code=? AND round=1").bind(code).first();
    const made = await env.DB.prepare("SELECT COUNT(*) AS n FROM iv_jobs WHERE code=?").bind(code).first();
    return json({ ok: true, kind: q.kind, left: q.left, expires: q.expires, hist, jobs, runs: runs.n, jobsMade: made.n, jobLimit: JOB_LIMIT[q.kind] || 3,
      scn: Object.entries(SCN).map(([id, c]) => ({ id, t: c.t, secs: c.secs, prep: c.prep, rub: c.rub, questions: c.questions })),
      tracks: Object.entries(TRACKS).map(([id, t]) => ({ id, t: t.t, qs: t.qs })), rubs: Object.fromEntries(Object.keys(ALLRUB).map((k) => [k, rubOut(k)])),
      ...(isAP(q.kind) ? { ap: true, regs: Object.entries(AP_REG).map(([id, r]) => ({ id, t: r.t, place: r.place, kp: r.kp, ks: r.ks, f: r.f })), fields: Object.entries(AP_FIELDS).map(([id, f]) => ({ id, t: f.t, qs: f.qs })), rubOf: AP_RUBOF, trialRuns: AP_RUNS_TRIAL } : {}) });
  }
  if (path === "/api/progress") {
    const book = (await env.DB.prepare("SELECT said, better, hint_zh, scenario, box, done FROM mistakes WHERE code=? ORDER BY created DESC LIMIT 60").bind(code).all()).results;
    return json({ book });
  }
  if (path === "/api/iv/job") {
    const op = s(p.op, 10);
    if (op === "del") { await env.DB.prepare("UPDATE iv_jobs SET del=1 WHERE id=? AND code=?").bind(+p.id || 0, code).run(); return json({ ok: true }); }
    if (op === "sheet") return await sheetGen(env, p, code, lang);
    if (op === "date") {
      const j = await getJob(env, code, p.id); if (!j) return err(L(lang, "没有这个目标岗位", "Job not found"));
      j.date = /^\d{4}-\d{2}-\d{2}$/.test(p.date || "") ? p.date : ""; const { id, ...d } = j;
      await env.DB.prepare("UPDATE iv_jobs SET data=? WHERE id=?").bind(JSON.stringify(d), id).run(); return json({ ok: true, job: j });
    }
    // 新建目标岗位：贴 JD → AI 出 5 道题 + 3 个核心能力
    if (q.left <= 0) return err(L(lang, "本月次数已用完，下个月 1 号自动恢复", "You've used this month's quota. It resets on the 1st."));
    const lim = JOB_LIMIT[q.kind] || 3;
    const AP = isAP(q.kind);
    if (q.kind === "ivtrial" || q.kind === "aptrial") { const m = await env.DB.prepare(jobsSQL(AP)).bind(code).first(); if (m.n >= lim) return err(q.acct ? (AP ? "免费体验可以添加 1 个申请项目。开通留学面会员后可以同时保存 30 个。" : "免费体验可以贴 1 次 JD。开通求职面会员后可以同时保存 30 个目标岗位。") : AP ? L(lang, "体验码可以添加 1 个申请项目。想给更多项目出题，可以购买申请面试冲刺卡（29.9 元 / 14 天）", "The trial includes 1 program. Get the Admission Interview pass to add more.") : L(lang, "体验码可以贴 1 次 JD。想给更多岗位出题，可以购买冲刺卡或春招季卡", "The trial includes 1 job description. Get a Sprint or Season pass to add more.")); }
    else { const m = await env.DB.prepare(jobsSQL(AP, true)).bind(code).first(); if (m.n >= lim) return err(AP ? L(lang, `最多同时保存 ${lim} 个申请项目，先删掉一个旧的`, `You can keep up to ${lim} programs. Remove one first.`) : L(lang, `最多同时保存 ${lim} 个目标岗位，先删掉一个旧的`, `You can keep up to ${lim} target jobs. Remove one first.`)); }
    if (AP) return await apAdd(env, p, code, q, now, lang);
    const track = TRACKS[s(p.track, 10)] ? s(p.track, 10) : "";
    const jd = s(p.jd, 6000).trim(), role0 = s(p.role, 80).trim(), comp0 = s(p.company, 60).trim(), cv = s(p.cv, 8000).trim();
    const file = String(p.file || ""), fmime = String(p.fmime || "").toLowerCase();
    if (file.length > 7e6) return err(L(lang, "简历文件太大了（上限约 5MB），可以改成粘贴文字", "That file is too large (max about 5MB). Paste the text instead."));
    const hasFile = file.length > 100 && /^(application\/pdf|image\/(jpeg|png|webp))$/.test(fmime);
    if (file.length > 100 && !hasFile) return err(L(lang, "简历只支持 PDF 或图片（JPG/PNG），Word 文档请先另存为 PDF，或直接粘贴文字", "Resume must be a PDF or an image (JPG/PNG). Save Word files as PDF, or paste the text."));
    if (jd.length < 80 && !role0) return err(L(lang, "JD 太短了：请把岗位描述整段粘贴进来（至少几行），或者至少填岗位名称", "That JD is too short. Paste the full job description, or at least enter the job title."));
    const jPrompt =
`You prepare Chinese international students in the US for English job interviews (internships and full-time roles).
${track ? "Career track: " + TRACKS[track].t[1] + "\n" : ""}${comp0 ? "Company: " + comp0 + "\n" : ""}${role0 ? "Job title: " + role0 + "\n" : ""}Job description:
"""
${jd || "(not provided: infer typical requirements from the job title)"}
"""
${hasFile ? "The candidate's resume is attached.\n" : cv ? "The candidate's resume:\n\"\"\"\n" + cv + "\n\"\"\"\n" : ""}1. Identify the company name and job title (from the JD if possible).
2. Pick the 3 abilities this employer cares about MOST. Each: a 1-4 word English label, a short Chinese label, and an EXACT short phrase copied from the JD that shows it (or "-" if no JD).
3. Write 5 realistic interview questions a recruiter or hiring manager for THIS role would ask: Q1 "Why this company/role", Q2 and Q3 behavioral questions targeting the abilities, Q4 a role-specific question (for software roles: explain a project or technical decision, NOT a coding puzzle), Q5 a probing follow-up style question. Each with a natural Chinese translation.
Write Chinese as normal Simplified Chinese characters. Reply in EXACTLY this line format, nothing else (no JSON, no markdown):
COMPANY: <company or ->
ROLE: <job title>
SKILL1: <English label> | <中文> | <exact JD phrase or ->
SKILL2: ...
SKILL3: ...
Q1: <English question> | <中文>
Q2: ...
Q3: ...
Q4: ...
Q5: ...${hasFile || cv ? `
BG1: <short English fact about the candidate useful in this interview: degree, internships or projects with numbers, skills. Never names, phone, email, address, ID or birth date>
BG2: ...
BG3: ...
BG4: ...` : ""}`;
    const o = lines(hasFile ? await gemParts(env, [{ inline_data: { mime_type: fmime, data: file } }, { text: jPrompt }], 0.4) : (await ai(env, [{ role: "user", content: jPrompt }], 0.4, IV_MODEL, true)).text);
    const sp = (x) => String(x || "").split("|").map((y) => y.trim());
    const skills = [1, 2, 3].map((i) => { const [en, z, ev] = sp(o["SKILL" + i]); return { en: s(en, 40), zh: zh(z, 20), ev: ev && ev !== "-" ? s(ev, 120) : "" }; }).filter((x) => x.en);
    const qs = [1, 2, 3, 4, 5].map((i) => { const [en, z] = sp(o["Q" + i]); return { en: s(en, 300), zh: zh(z, 200), t: i === 2 || i === 3 ? "b" : "g" }; }).filter((x) => x.en.length > 8);
    if (skills.length < 2 || qs.length < 4) throw new Error(L(lang, "AI 这次没读懂这段 JD，请再试一次，或者只粘贴岗位职责和要求部分", "The AI couldn't read that JD. Try again, or paste just the responsibilities and requirements."));
    const comp = comp0 || (o.COMPANY && o.COMPANY !== "-" ? s(o.COMPANY, 60) : "");
    const bg = [1, 2, 3, 4].map((i) => s(o["BG" + i], 200).trim()).filter((x) => x && x !== "-");
    const job = { track, company: comp, role: role0 || s(o.ROLE, 80) || "Target role", date: /^\d{4}-\d{2}-\d{2}$/.test(p.date || "") ? p.date : "", skills, qs, bg, cv: !!(hasFile || cv), at: now };
    const ins = await env.DB.prepare("INSERT INTO iv_jobs (code, at, del, data) VALUES (?,?,0,?) RETURNING id").bind(code, now, JSON.stringify(job)).first();
    await addTurn(env, code);
    return json({ job: { id: ins.id, ...job }, left: q.left - 1 });
  }

  if (q.left <= 0) return err(L(lang, "本月次数已用完，下个月 1 号自动恢复", "You've used this month's quota. It resets on the 1st."));

  // 录音转文字：浏览器连不上网页语音识别（国内手机常见）时，录音交给 Gemini 转写。不扣次数
  if (path === "/api/iv/stt") {
    const audio = String(p.audio || "");
    if (!audio) return err(L(lang, "没有录到声音", "No audio received"));
    if (audio.length > 6e6) return err(L(lang, "录音太长了，请控制在 2 分钟内", "Recording is too long (keep it under 2 minutes)"));
    const r = await transcribe(env, audio, p.mime);
    if (r.ok) return json({ text: r.text });
    if (r.last === 429) return err(L(lang, "今天大家练得太多，AI 免费额度暂时用完了，可以先打字作答，或用输入法语音键", "The free AI quota is used up for now. Type your answer, or use your keyboard's mic key."), 503);
    return err(L(lang, "转文字服务这会儿很忙（" + r.last + "），录音还在，点「再提交一次」就行；也可以改为打字", "The transcription service is busy (" + r.last + "). Your recording is kept: tap Submit again, or type instead."), 503);
  }

  // 申请面试：给任意一道题生成个性化练习提纲（用申请项目的背景要点），不是背诵稿
  if (path === "/api/ap/outline") {
    if (!isAP(q.kind)) return err(L(lang, "这个码不能用申请面试功能", "This code doesn't include admission interviews"));
    const en = s(p.en, 300).trim(); if (en.length < 8) return err(L(lang, "没有这道题", "Question not found"));
    const j = p.job ? await getJob(env, code, p.job) : null, prog = j && j.ap ? j : null, R = AP_REG[(prog && prog.reg) || s(p.reg, 4)] || AP_REG.hk;
    const t = await gemParts(env, [{ text:
`A Chinese student is preparing for an English admission interview for a master's program in ${R.place}.
${prog ? `Program: ${prog.program}${prog.school ? " at " + prog.school : ""}. It values: ${prog.skills.map((x) => x.en).join(", ")}.
` : ""}${prog && prog.bg.length ? "Applicant's background: " + prog.bg.join(" / ") + "\n" : "No background given: use placeholders like (your internship).\n"}Interview question: "${en}"
Write a short answer OUTLINE for practice, NOT a script: 3 points in simple English. Use the applicant's real background where it fits; never invent experiences; mark missing parts as "(add: ...)". Then one reminder in ${LANG}.
Reply in EXACTLY this one-line format, nothing else:
O: <point 1>; <point 2>; <point 3> | <reminder>` }], 0.4);
    const o = lines(t), [pts, tip] = String(o.O || "").split("|").map((y) => y.trim());
    const ol = { pts: String(pts || "").split(/;|；/).map((x) => s(x, 200).trim()).filter(Boolean).slice(0, 4), tip: zh(tip, 160) };
    if (ol.pts.length < 2) throw new Error(L(lang, "AI 这次没写好提纲，请再点一次", "The AI couldn't write an outline. Tap again."));
    await addTurn(env, code);
    return json({ ol, left: q.left - 1 });
  }

  if (path === "/api/iv/score") {
    const Q = await resolveQ(env, code, p);
    if (!Q) return err(L(lang, "没有这道题", "Question not found"));
    const round = p.round === 2 ? 2 : 1;
    if (q.kind === "ivtrial" && round === 1) {
      const n = await env.DB.prepare(runsSQL(false)).bind(code).first();
      if (n.n >= (q.acct ? 3 : 1)) return err(q.acct ? "免费体验包含 1 次完整的求职面练习，已经用完了。开通求职面会员后可以继续练。" : L(lang, "体验码可以完整练 1 题。想继续练，可以购买冲刺卡（29.9 元 / 14 天）或春招季卡（69 元 / 90 天）", "The trial includes 1 full practice. Get a Sprint (14 days) or Season pass (90 days) to keep going."));
    }
    if (q.kind === "aptrial" && round === 1) {
      const n = await env.DB.prepare(runsSQL(true)).bind(code).first();
      if (n.n >= AP_RUNS_TRIAL) return err(q.acct ? "免费体验包含 5 次留学面打分（正好一套 Kira 全真模拟），已经用完了。开通留学面会员后可以继续练。" : L(lang, "体验码包含 1 次完整的 5 题模拟，已经用完了。想继续练，可以购买申请面试冲刺卡（29.9 元 / 14 天）", "The trial includes one full 5-question mock, and it's used up. Get the Admission Interview pass (14 days) to keep going."));
    }
    if (Q.ap && !isAP(q.kind)) return err(L(lang, "这个码不能用申请面试功能", "This code doesn't include admission interviews"));
    const R = ALLRUB[Q.rub].items, SK = Q.skills || [];
    const answer = s(p.answer, 3000).trim();
    const words = answer.split(/\s+/).filter(Boolean).length;
    // 空转写 / 太短：不打分、不记历史、不扣次数，让学员留在这道题重录或打字
    if (words < 4) return err(L(lang, "回答太短了（不到 4 个英文单词），AI 没法评分，这次不计次数。请重新录音或改为打字后再提交。", "That answer is too short (under 4 English words) to score. This attempt isn't counted. Record again or type your answer, then submit."));
    let r;
    {
      const prev = round === 2 && p.prev ? `\nTheir FIRST attempt (scored ${+p.prev.score || 0}/10) was: "${s(p.prev.answer, 2000)}"\nScore the new attempt on exactly the same scale, independently and honestly. If it really is better, the score should show it; if not, do not inflate it.` : "";
      const skl = SK.length ? `\nThe ${Q.ap ? "program" : "job description"} stresses these ${Q.ap ? "qualities" : "abilities"}: ${SK.map((x, i) => `${i + 1}. ${x.en}`).join("; ")}. Check whether the answer gives concrete evidence of each.` : "";
      const RG = Q.ap ? (AP_REG[Q.reg] || AP_REG.hk) : null, fu = Q.ap && Q.mode === "live";
      r = await ai(env, [{ role: "user", content:
`${Q.ap ? `You are a strict but kind graduate admissions interviewer for master's programs in ${RG.place}, coaching a Chinese applicant for an English admission interview${Q.prog ? ` (program: ${Q.prog.program}${Q.prog.school ? " at " + Q.prog.school : ""})` : ""}. ${Q.mode === "kira" ? "This is a one-take recorded video answer (Kira-style)." : "This is a live interview with a professor or admissions officer."}` : "You are a strict but kind US recruiter coaching a Chinese international student for English job interviews."}
Interview question: "${Q.en}"${Q.want ? `
What a ${Q.ap ? "admissions" : "hiring"} interviewer for ${Q.field || "this field"} wants to hear in this answer (from patterns in real interview reports): ${Q.want}` : ""}${Q.traps && Q.traps.length ? `\nCommon mistakes in this field: ${Q.traps.join(" / ")}` : ""}
Time limit: ${Q.secs} seconds, answered by speaking (speech-recognition text: ignore punctuation, capitalisation and small recognition glitches).
Student's answer: "${answer}"${prev}${skl}

Score 0-10 (integer) as ${Q.ap ? "an admissions interviewer" : "a recruiter"} would:
0-2 off-topic or a few words; 3-4 understandable but broken English and no structure; 5-6 clear enough but generic or missing parts; 7-8 well structured, specific, natural; 9-10 polished, concise, specific results, memorable.
Content checklist (yes only if clearly present): ${R.map(([k, l, le, d, de]) => `"${k}": ${le} (${de})`).join("; ")}
Write all feedback (VERDICT, NOTE, SNOTE, GOOD, HINT, MEANING, NEXT) in ${LANG}. Quotes, BETTER and REWRITE stay in English.
FEEDBACK RULES (very important, the student pays for feedback that is specific to THEM):
- Every NOTE and NEXT must point at something in THIS answer (quote 2-6 of their words, or name the exact part that is missing) and say exactly what to say instead, with a short English phrase they can use.
- Never write empty advice such as "be more specific", "add more details", "practice more", "improve your English", "great job", "well done", "keep it up", "overall good". If you would write that, instead write WHICH detail to add and an example of it.
- Use the student's own facts. Never invent experiences, numbers, schools or companies for them; where a fact is missing, write a placeholder like [your number] or [course name].
- Sound like a real interviewer thinking out loud, not like a report.
Pick the 3 sentences (or fragments) that would most raise the score if fixed: grammar, Chinglish, vague wording or a missing specific. Quote them EXACTLY as the student said them.
For each give a hint that points to the problem WITHOUT giving the answer, a better natural English version in the student's own meaning, and the meaning${lang === "en" ? " restated simply" : " in Chinese"}.
Reply in EXACTLY this line format, one item per line, nothing else (no JSON, no markdown):
SCORE: <integer 0-10>
VERDICT: <one sentence: what an interviewer would remember (or not) after hearing THIS answer, mentioning one concrete thing they said>
CHECK: ${R.map(([k]) => k + "=yes/no").join("; ")}
${R.map(([k, l, le, d, de], i) => `NOTE${i + 1}: <one sentence about "${le}" (${de}) in THIS answer: if present, say concretely what worked and how to make it sharper; if missing or weak, say exactly what to add, with a short English example phrase>`).join("\n")}
${SK.length ? `SKILLS: ${SK.map((x, i) => "s" + (i + 1) + "=yes/no").join("; ")}\n${SK.map((x, i) => `SNOTE${i + 1}: <one sentence: did the answer show "${x.en}"? if not, which experience to mention and a short English example phrase>`).join("\n")}\n` : ""}GOOD: <one short sentence on what they did well>
Q1: <exact quote>
HINT1: <hint>
BETTER1: <better English>
MEANING1: <meaning>
Q2: ...
HINT2: ...
BETTER2: ...
MEANING2: ...
Q3: ...
HINT3: ...
BETTER3: ...
MEANING3: ...
NEXT: <one short sentence: the single most important thing to do in the next attempt, naming the exact sentence or part to change>
REWRITE: <the student's answer rewritten as a strong spoken answer of about ${Math.round(Q.secs * 2)} words or fewer, keeping THEIR facts and meaning, following the checklist order, with [placeholders] for facts they did not give. One paragraph, simple natural English.>${fu ? "\nFOLLOWUP: <the natural follow-up question this interviewer would ask next, based on THIS answer, in English> | <中文>" : ""}` }], 0.2, IV_MODEL, true);
      const o = lines(r.text);
      if (!/\d/.test(o.SCORE || "")) throw new Error(L(lang, "AI 这次回答格式乱了，请再提交一次", "The AI reply was garbled. Please submit again."));
      const kv = (t) => Object.fromEntries((t || "").split(/[;；,，]/).map((x) => x.split(/[=:：]/).map((y) => y.trim().toLowerCase())));
      const chk = kv(o.CHECK), sk = kv(o.SKILLS);
      r = { _m: r._m, score: parseInt(o.SCORE.match(/\d+/)[0]), good_zh: o.GOOD, next_zh: o.NEXT, verdict: o.VERDICT || "", rewrite: o.REWRITE || "",
        rubric: Object.fromEntries(R.map(([k]) => [k, /^(yes|y|true)/.test(chk[k.toLowerCase()] || "")])),
        notes: Object.fromEntries(R.map(([k], i) => [k, o["NOTE" + (i + 1)] || ""])),
        skills: Object.fromEntries(SK.map((x, i) => ["s" + (i + 1), /^(yes|y|true)/.test(sk["s" + (i + 1)] || "")])),
        snotes: Object.fromEntries(SK.map((x, i) => ["s" + (i + 1), o["SNOTE" + (i + 1)] || ""])),
        fix: [1, 2, 3].map((i) => ({ quote: (o["Q" + i] || "").replace(/^["“]|["”]$/g, ""), hint_zh: o["HINT" + i], better: o["BETTER" + i], meaning_zh: o["MEANING" + i] })),
        fu: fu && o.FOLLOWUP ? (([en, z]) => ({ en: s(en, 300), zh: zh(z, 200) }))(String(o.FOLLOWUP).split("|").map((y) => y.trim())) : null };
    }
    const score = Math.max(0, Math.min(10, Math.round(+r.score || 0)));
    const fix = (Array.isArray(r.fix) ? r.fix : []).slice(0, 3).map((f) => ({ quote: s(f.quote, 300), hint_zh: zh(f.hint_zh, 200) || L(lang, "先自己想想这句哪里可以说得更地道，再点「看参考说法」", "Think about how to say this more naturally, then tap “Show a better version”."), better: s(f.better, 400), meaning_zh: zh(f.meaning_zh, 200) })).filter((f) => f.quote && f.better);
    const rubric = Object.fromEntries(R.map(([k]) => [k, !!(r.rubric && r.rubric[k])]));
    const notes = Object.fromEntries(R.map(([k, l, le, d, de, e]) => [k, zh(r.notes && r.notes[k], 260) || (rubric[k]
      ? L(lang, `讲到了「${d}」。想更好：说得更具体，比如 ${e}`, `You covered ${de}. To make it stronger, be more specific, e.g. "${e}"`)
      : L(lang, `这一块还没讲到：${d}。可以这样说：${e}`, `Missing: ${de}. You could say: "${e}"`))]));
    const skills = SK.map((x, i) => { const k = "s" + (i + 1), y = !!(r.skills && r.skills[k]); return { en: x.en, zh: x.zh, y, note: zh(r.snotes && r.snotes[k], 260) || (y ? L(lang, `体现了「${x.zh || x.en}」，再加一个数字会更有说服力。`, `You showed ${x.en}. Add a number to make it more convincing.`) : L(lang, `还没体现${Q.ap ? "项目" : " JD "}看重的「${x.zh || x.en}」。挑一段最能证明它的经历，用一句话讲清你做了什么、结果如何。`, `You haven't shown "${x.en}" yet. Pick one experience that proves it and say what you did and the result in one sentence.`)) }; });
    // 报告要用的字段（分数、改句、点评）不齐 = 评分没完成：不记历史、不扣次数，让学员重试
    if (!Number.isFinite(+r.score) || !fix.length || !(r.good_zh || r.next_zh)) return err(L(lang, "评分暂未完成，可重试。你的回答已保留。", "Scoring isn't finished yet. Please try again. Your answer is kept."), 502);
    await addTurn(env, code);
    await env.DB.prepare("INSERT INTO iv_runs (code, sc, round, score, at, data) VALUES (?,?,?,?,?,?)").bind(code, s(p.sc, 10), round, score, now, JSON.stringify({ key: Q.key, title: Q.title, qi: +p.qi || 0, words })).run();
    const fu = r.fu && r.fu.en && r.fu.en.length > 8 ? r.fu : null;
    return json({ score, rubric, notes, skills, good_zh: zh(r.good_zh, 240), fix, next_zh: zh(r.next_zh, 240), verdict: zh(r.verdict, 260), rewrite: s(r.rewrite, 2000).replace(/^["“]|["”]$/g, ""), fu, m: r._m || "" });
  }

  // 重说一句，判对后放进错句本
  if (path === "/api/iv/fix") {
    const quote = s(p.quote), better = s(p.better), retry = s(p.text).trim();
    let r = { fixed: false, comment_zh: L(lang, "没关系，看一眼参考说法，面试前再过一遍。", "No worries. Read the better version and review it before your interview.") };
    if (retry) {
      r = await ai(env, [{ role: "user", content:
`A Chinese student practising a job interview said: "${quote}"
Coach's hint: ${s(p.hint_zh, 200)}
They tried again (speech-recognition text, ignore punctuation/case/small glitches): "${retry}"
Did they fix the problem with natural, correct English that keeps the meaning? Wording may differ from "${better}". Be strict.
Reply in EXACTLY this 2-line format, nothing else (no JSON, no markdown):
FIXED: yes/no
COMMENT: <one short sentence in ${LANG}: praise what they fixed, or say what is still off>` }], 0.2, IV_MODEL, true);
      const o = lines(r.text);
      r = { fixed: /^(yes|y|true)/i.test(o.FIXED || ""), comment_zh: o.COMMENT || "" };
      await addTurn(env, code);
    }
    await saveMistake(env, code, "iv-" + now, { title: L(lang, "面试 · ", "Interview · ") + s(p.title, 60) }, { said: quote, better, hint_zh: s(p.hint_zh, 300), meaning_zh: s(p.meaning_zh, 300) });
    return json({ fixed: !!r.fixed, comment_zh: zh(r.comment_zh, 300), better });
  }
  return err(L(lang, "面试冲刺站没有这个功能", "Not available on this site"));
}
