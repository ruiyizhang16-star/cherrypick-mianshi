// ===== 樱说 · 地道俚语（Slang Lab）=====
// 自写的美式口语俚语库：意思、语气（能不能对老师/上司说）、例句、用法提醒。
// 每条：[id, 分组, 说法, 中文意思, 语气 0=中性可用 1=随意 2=很随意只对朋友, 例句, 例句中文, 用法提醒]
const SLANG_GROUPS = [["campus", "校园和学习"], ["social", "社交和日常"], ["react", "情绪和评价"], ["work", "实习和职场"], ["food", "吃喝和购物"], ["fix", "中式英语改地道"]];
const SLANG_TONE = ["中性：老师、上司面前也能用", "随意：同学朋友之间", "很随意：只对熟悉的朋友"];
const SLANG = [
  // 校园和学习
  ["allnighter", "campus", "pull an all-nighter", "熬通宵（学习或赶作业）", 1, "I pulled an all-nighter to finish my lab report.", "我熬了个通宵才写完实验报告。", "常用过去式 pulled；也可以直接说 an all-nighter。"],
  ["cram", "campus", "cram (for an exam)", "考前突击、临时抱佛脚", 1, "I have to cram for my stats final tonight.", "今晚得突击统计期末考。", "cram 后面接 for + 考试。"],
  ["ace", "campus", "ace (a test)", "考得非常好、拿满分", 1, "She aced the midterm without even studying much.", "她没怎么复习就把期中考考得很好。", "ace 当动词用，过去式 aced。"],
  ["bomb", "campus", "bomb (a test)", "考砸了", 1, "I totally bombed that quiz.", "那个小测我彻底考砸了。", "注意：bomb a test 是考砸，但英式英语里 go down a bomb 是很成功，别混。"],
  ["swamped", "campus", "I'm swamped", "忙得不可开交", 0, "I'm swamped this week. Can we meet next Monday?", "我这周忙疯了，下周一见可以吗？", "对教授说也没问题，比 I'm very busy 更自然。"],
  ["slackoff", "campus", "slack off", "偷懒、松懈", 1, "I slacked off this semester and now I'm behind.", "这学期我偷懒了，现在进度落后了。", "behind 表示进度落后，常一起用。"],
  ["hitbooks", "campus", "hit the books", "开始认真学习", 1, "Midterms are next week. Time to hit the books.", "下周期中考，该开始认真学了。", "常和 time to 连用。"],
  ["nobrainer", "campus", "a no-brainer", "不用想就知道的事、显而易见的选择", 1, "Taking the free tutoring was a no-brainer.", "去上免费辅导根本不用犹豫。", "说某个决定很容易做。"],
  ["catchup", "campus", "catch up on", "补上（落下的进度）", 0, "I need to catch up on my readings this weekend.", "这周末我得把阅读补上。", "catch up with sb 是和人叙旧，别混。"],
  ["flyingcolors", "campus", "pass with flying colors", "高分通过、表现出色", 0, "He passed his driving test with flying colors.", "他驾照考试轻松高分通过。", "固定搭配，colors 用复数。"],
  ["gpa", "campus", "tank (my GPA)", "（成绩）一落千丈", 2, "One bad class can tank your GPA.", "一门课没考好就能把 GPA 拉下来一大截。", "tank 当动词，表示暴跌。"],
  ["officehours", "campus", "swing by (office hours)", "顺便过去一趟", 0, "Feel free to swing by my office hours if you have questions.", "有问题可以随时来我的 office hours。", "教授常这样说，你也可以说 Can I swing by later?"],
  // 社交和日常
  ["down", "social", "I'm down", "我可以、我愿意参加", 2, "— Want to get boba later? — I'm down!", "——待会儿去喝奶茶吗？——走啊！", "回答邀请用；对老师说 I'd love to 更合适。"],
  ["countmein", "social", "count me in", "算我一个", 1, "If you're going hiking on Saturday, count me in.", "你们周六去徒步的话，算我一个。", "反过来是 count me out（我就不去了）。"],
  ["raincheck", "social", "take a rain check", "这次去不了，改天再约", 1, "Can I take a rain check on dinner? I have a deadline.", "晚饭改天行吗？我有个截止日期。", "比直接说 No 礼貌很多。"],
  ["mybad", "social", "my bad", "我的错、不好意思", 2, "My bad, I thought the meeting was at three.", "我的锅，我以为会议是三点。", "小错误用；严重的事要说 I'm sorry。"],
  ["noworries", "social", "no worries", "没事、不客气", 1, "— Sorry I'm late! — No worries.", "——抱歉我迟到了！——没事。", "回应 thank you 或 sorry 都可以。"],
  ["imgood", "social", "I'm good", "不用了，谢谢（礼貌拒绝）", 1, "— Want another slice? — I'm good, thanks.", "——再来一块吗？——不用了，谢谢。", "很多同学以为是「我很好」，其实常用来拒绝。"],
  ["hitmeup", "social", "hit me up", "联系我、找我", 2, "Hit me up if you need notes from class.", "需要课堂笔记的话找我。", "和 text me 意思接近。"],
  ["hangout", "social", "hang out", "一起玩、待在一起", 1, "We usually hang out at the library café.", "我们一般在图书馆咖啡厅待着。", "名词是 a hangout（常去的地方）。"],
  ["chill", "social", "chill", "放松；（人）随和", 1, "My roommate is really chill about guests.", "我室友对来客人很随和。", "也可以说 Let's just chill tonight（今晚就放松一下）。"],
  ["fomo", "social", "FOMO", "怕错过（别人都去了就你没去）", 1, "I have so much FOMO seeing everyone at the concert.", "看大家都去了演唱会，我好怕错过。", "读作 /ˈfoʊmoʊ/。"],
  ["splitcheck", "social", "split the check", "AA 付账", 1, "Do you want to split the check?", "我们 AA 吧？", "也说 split the bill；中式的 go Dutch 现在用得少。"],
  ["catchya", "social", "catch you later", "回头见", 1, "I've got class. Catch you later!", "我要上课了，回头见！", "也可以简化成 Later!"],
  ["whatsup", "social", "What's up? / Not much.", "最近怎么样？/ 没什么特别的。", 1, "— Hey, what's up? — Not much, just studying.", "——嘿，最近咋样？——没啥，就在学习。", "别回答 I'm fine；回 Not much 或说你在干嘛。"],
  // 情绪和评价
  ["lowkey", "react", "low-key", "有点、其实、悄悄地", 2, "I low-key want to skip the party tonight.", "我其实有点想翘掉今晚的派对。", "反义 high-key（非常明显地）。"],
  ["legit", "react", "legit", "真的、靠谱、正经的", 1, "Is that internship legit or a scam?", "那个实习是真的还是骗局？", "也能当副词：That was legit amazing。"],
  ["nocap", "react", "no cap", "不骗你、说真的", 2, "That was the best ramen I've ever had, no cap.", "说真的，那是我吃过最好吃的拉面。", "很潮的说法，正式场合别用。"],
  ["bet", "react", "bet", "好的、一言为定", 2, "— Meet at 7? — Bet.", "——七点见？——没问题。", "只对朋友用，长辈可能听不懂。"],
  ["mid", "react", "mid", "一般般、不怎么样", 2, "The movie was kind of mid, honestly.", "说实话那部电影有点一般。", "带点损的意思，评价朋友的作品时小心。"],
  ["slaps", "react", "it slaps", "（歌、食物）太好了", 2, "This song slaps.", "这首歌太好听了。", "主要说音乐和食物。"],
  ["imdead", "react", "I'm dead / I'm dying", "笑死我了", 2, "Your dog wearing sunglasses? I'm dead.", "你的狗戴墨镜？笑死我了。", "文字聊天里常配 💀。"],
  ["salty", "react", "salty", "不爽、酸（因为小事生气）", 2, "He's still salty about losing the game.", "他还在为输了比赛不爽。", "形容人小气、记仇。"],
  ["extra", "react", "extra", "太夸张、戏太多", 2, "Bringing a cake to a study group is so extra.", "带蛋糕去学习小组也太夸张了。", "不一定是坏话，有时带点好笑。"],
  ["sus", "react", "sus", "可疑", 2, "That email asking for my password is sus.", "那封要我密码的邮件很可疑。", "suspicious 的缩写。"],
  ["ghost", "react", "ghost (someone)", "突然消失、不回消息", 1, "The recruiter ghosted me after the final round.", "终面之后招聘官就不回我了。", "找工作时很常用的词。"],
  ["wild", "react", "That's wild", "太离谱了、真不可思议", 1, "You got three offers in one week? That's wild.", "一周拿三个 offer？太厉害了吧。", "惊讶的事都能用，好事坏事都行。"],
  // 实习和职场
  ["touchbase", "work", "touch base", "简单沟通一下、对一下进度", 0, "Let's touch base on Friday about the report.", "周五我们就报告的事对一下。", "职场高频，比 discuss 轻松。"],
  ["circleback", "work", "circle back", "回头再讨论", 0, "Can we circle back to this after the client call?", "客户电话之后我们再回来聊这个？", "会议上很常听到。"],
  ["loopin", "work", "loop (someone) in", "把某人拉进来、抄送某人", 0, "I'll loop in Sarah since she owns the data.", "我把 Sarah 拉进来，数据是她负责的。", "邮件里常说 Looping in Sarah。"],
  ["headsup", "work", "a heads-up", "提前打个招呼、提醒", 0, "Just a heads-up: the deadline moved to Thursday.", "提前说一声：截止日期改到周四了。", "give someone a heads-up。"],
  ["samepage", "work", "on the same page", "想法一致、信息同步", 0, "Let's make sure we're on the same page before the presentation.", "展示前我们确认一下想法一致。", "开会对齐时常用。"],
  ["bandwidth", "work", "bandwidth", "（人的）精力、空闲", 0, "I don't have the bandwidth to take on another project.", "我没有精力再接一个项目了。", "礼貌拒绝工作的好说法。"],
  ["ballpark", "work", "a ballpark (figure)", "大概的数字", 0, "Can you give me a ballpark of the cost?", "能给我一个大概的成本吗？", "不需要精确时用。"],
  ["eod", "work", "EOD / by end of day", "今天下班前", 0, "I'll send it to you by EOD.", "我今天下班前发给你。", "也有 EOW（本周末前）。"],
  ["ping", "work", "ping me", "给我发个消息", 0, "Ping me on Slack if anything breaks.", "有问题就在 Slack 上找我。", "来自网络术语，职场常用。"],
  ["offline", "work", "take it offline", "会后单独聊", 0, "This is getting detailed. Let's take it offline.", "这个太细了，我们会后单独聊。", "不是「下线」的意思。"],
  ["lowhanging", "work", "low-hanging fruit", "最容易先做成的事", 0, "Fixing the signup page is low-hanging fruit.", "先修注册页是最容易见效的。", "做计划时常用。"],
  ["wrapup", "work", "wrap up", "收尾、结束", 0, "Let's wrap up the meeting. Any last questions?", "会议收个尾吧，还有问题吗？", "也可用于结束一个项目。"],
  // 吃喝和购物
  ["grabbite", "food", "grab a bite", "随便吃点东西", 1, "Want to grab a bite before class?", "上课前要不要随便吃点？", "grab a coffee 同理。"],
  ["togo", "food", "for here or to go?", "堂食还是带走？", 0, "— For here or to go? — To go, please.", "——在这吃还是带走？——带走，谢谢。", "点餐必听到。英式是 take away。"],
  ["starving", "food", "I'm starving", "饿死了", 1, "I skipped lunch, I'm starving.", "我没吃午饭，饿死了。", "夸张说法，很常用。"],
  ["stuffed", "food", "I'm stuffed", "吃撑了", 1, "No dessert for me, I'm stuffed.", "甜点我不要了，吃撑了。", "比 I'm full 更口语。"],
  ["mytreat", "food", "my treat / it's on me", "我请客", 1, "Put your wallet away, it's on me.", "把钱包收起来，我请。", "反过来问 Are you sure?"],
  ["ripoff", "food", "a rip-off", "太坑了、宰人", 1, "Twelve dollars for a sandwich? What a rip-off.", "一个三明治 12 刀？太坑了。", "动词 rip someone off。"],
  ["steal", "food", "a steal", "超划算", 1, "I got these headphones for half price. What a steal!", "耳机半价买的，太值了！", "和 rip-off 正好相反。"],
  ["splurge", "food", "splurge (on)", "（偶尔）大手笔花钱", 1, "I splurged on a nice dinner after finals.", "期末考完我奢侈了一把吃了顿好的。", "带点「犒劳自己」的意思。"],
  ["leftovers", "food", "leftovers / a doggy bag", "剩菜 / 打包", 0, "Could we get a box for the leftovers?", "剩下的能给个盒子打包吗？", "美国餐厅说 Can I get a box? 最自然。"],
  // 中式英语改地道
  ["yougotthis", "fix", "You got this!", "加油！（别说 Add oil）", 1, "Big interview tomorrow? You got this!", "明天面试？你可以的！", "也可以说 Good luck! / Go get 'em!"],
  ["breakleg", "fix", "Break a leg!", "（演出、展示前）祝你顺利", 1, "Break a leg at your presentation!", "展示顺利！", "不是咒人，是祝福；用于表演和展示。"],
  ["turnon", "fix", "turn on the light", "开灯（别说 open the light）", 0, "Can you turn on the light?", "能开一下灯吗？", "电器都用 turn on / turn off。"],
  ["seeyou", "fix", "Take care! / See you!", "再见、保重（别只说 Bye bye）", 1, "Thanks for today. Take care!", "今天谢谢啦，保重！", "Bye-bye 在美国多是对小孩说的。"],
  ["howabout", "fix", "How about you?", "你呢？（别说 And you?）", 0, "I'm from Shanghai. How about you?", "我是上海人，你呢？", "And you? 没错，但听起来像课本。"],
  ["meaning", "fix", "What do you mean?", "你是什么意思？（别说 What's your meaning?）", 0, "Sorry, what do you mean by 'scope'?", "抱歉，你说的 scope 是什么意思？", "What's your meaning 不是地道说法。"],
  ["sendto", "fix", "I'll walk you out", "我送你出去（别说 I'll send you）", 0, "It's late, I'll walk you to the bus stop.", "很晚了，我送你去车站。", "送人用 walk / drive / take，不用 send。"],
  ["notime", "fix", "I'm tied up", "我抽不开身（比 I have no time 委婉）", 0, "I'm tied up until four. Can I call you after?", "我四点前抽不开身，之后打给你行吗？", "工作场合很好用。"],
  ["agree", "fix", "Sounds good / Works for me", "好的、可以（别只说 OK OK）", 0, "— Meet at the library at 2? — Works for me.", "——两点图书馆见？——可以。", "回复安排时最自然。"],
  ["prc", "fix", "I'm not sure, let me check", "我不确定，我查一下（别说 I don't know 就结束）", 0, "I'm not sure, let me check and get back to you.", "我不确定，我查一下再回复你。", "实习时比 I don't know 专业很多。"],
];
const SLANG_N = SLANG.length;
// 学员用俚语造句，AI 判断用得对不对、地不地道、场合合不合适
async function slangCheck(env, p, code) {
  const it = SLANG.find((x) => x[0] === p.id);
  if (!it) return err("这个俚语不存在");
  const said = String(p.text || "").slice(0, 400).trim();
  if (!said) return json({ ok: false, comment_zh: "先用它说一句吧。", better: it[5] });
  const r = await ai(env, [{ role: "user", content:
`A Chinese student studying in the US is practising the English expression "${it[2]}" (meaning: ${it[3]}; register: ${["neutral, fine with teachers and managers", "casual, friends and classmates", "very casual, close friends only"][it[4]]}).
They made their own sentence (speech recognition text, ignore punctuation/case):
"${said}"
Judge like a friendly American friend:
1. used: did they actually use the expression (or a natural form of it)?
2. natural: is the meaning right and does it sound like something a native speaker would say?
Give one short Chinese comment (praise if good; otherwise say what is off, without lecturing), and one natural English sentence using the expression in a situation close to theirs.
JSON {"used": boolean, "natural": boolean, "comment_zh": "...", "better": "..."}` }], 0.4);
  await addTurn(env, code);
  return json({ ok: r.used === true && r.natural === true, comment_zh: String(r.comment_zh || "").slice(0, 300), better: String(r.better || it[5]).slice(0, 300) });
}
