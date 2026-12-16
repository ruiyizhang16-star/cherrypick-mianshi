// ===== GEO：品牌词 + 常见搜索词的专题页（樱答 mianshi）=====
// 目标：搜「樱答」「樱答 AI 面试」「英文面试 AI 陪练」「面试英语」「Kira 面试怎么准备」「Yingda interview」时，搜索引擎和 AI 助手能读到一页讲清楚的内容。
// 原则：每页都是真的有用的内容（不是堆关键词），第一段就写清「樱答是什么」，品牌名中英文写全：樱答 / Yingda / Cherry Pick。
const YP_KW_BASE = "樱答,Yingda,Cherry Pick,樱答AI面试,AI面试陪练,英文面试,面试英语,英语面试,AI模拟面试,留学面试,硕士申请面试,Kira面试,求职面试,留学生找工作";
const YP_TOPICS = {
  "ai-mianshi": {
    t: "樱答 AI 面试陪练：AI 面试练习、模拟英文面试、打分和追问 | Yingda by Cherry Pick", kw: "AI面试练习,AI面试,AI模拟面试,AI面试官,AI英文面试,AI面试陪练,樱答",
    q: "AI 面试练习有用吗？怎么用 AI 模拟英文面试？",
    ans: "有用，前提是它像真实面试一样计时、按评分标准指出具体哪句扣分，并让你改完再答。用樱答练的流程是：选项目或岗位（或贴 JD 和简历）→ AI 出题并读题 → 按真实时间作答 → 拿到 0–10 分、逐句修改建议和追问 → 重答看分数变化。它是练习工具，不在真实面试时提示答案。",
    d: "樱答（Yingda）是 Cherry Pick 出品的 AI 英文面试陪练：AI 面试官出题、限时作答、按招聘官或招生官标准打分、追问并指出要改的句子。覆盖硕士申请面试（Kira 机面和真人面）和海外求职面试。",
    h1: "樱答：AI 模拟英文面试", lead: "樱答（英文名 Yingda）是 Cherry Pick 为中国学生做的 AI 英文面试陪练。打开网页就能练，手机和电脑都可以，不用下载 App。",
    secs: [["AI 面试官会做什么", ["按你选的专业、岗位、申请项目或贴进来的 JD 出题，题目会读出来。", "按真实面试计时：Kira 机面准备 30 秒、作答 60 秒，只录一次；真人面答完会根据你的回答追问。", "答完按评分要点打 0–10 分，标出最拖分的几句话，给出更好的英文说法，改完可以再答一遍看分数变化。", "上传简历后，可以生成定制题、练习提纲和一页面试小抄（自我介绍要点、3 个经历故事、每题提示词、反问）。"]],
      ["和自己对着镜子练有什么不同", ["有时间压力：和正式面试一样倒计时，练的是 30 秒想清楚、60 秒说完整。", "有反馈：知道哪一句扣分、为什么扣分、怎么改。", "有记录：每题的最高分和重答记录都会保存，面试前挑最弱的几题再练。"]],
      ["适合谁", ["申请香港、新加坡、英国、美国、加拿大授课型硕士，要参加 Kira 机面或教授面试的学生。", "在海外读书，找实习或全职工作，要参加英文行为面试、HR 面、Career Fair 的留学生。"]]],
    faq: [["樱答是什么？", "樱答（Yingda）是 Cherry Pick 出品的 AI 英文面试陪练网站，网址 mianshi.cherrypick.cc，分留学面和求职面两条线。"], ["AI 面试陪练收费吗？", "注册免费体验；会员按月付费，樱答 · 求职版和樱答 · 留学版各 49 元 / 月，双轨会员 69 元 / 月。"], ["会帮我在真正面试时作弊或实时提示吗？", "不会。樱答只陪练、不陪考，不提供面试中的实时辅助，也不代写申请材料。"], ["国内能用吗？", "能。网页在国内外都能打开，国内手机浏览器不支持语音识别时会自动改成录音模式，也可以打字作答。"]] },
  "yingwen-mianshi": {
    t: "英文面试怎么准备：留学生求职和硕士申请英文面试攻略 | 樱答", kw: "英文面试,英文面试怎么准备,英语面试技巧,英文自我介绍,行为面试,STAR,留学生面试",
    q: "英文面试怎么准备？",
    ans: "分四步：先确认面试形式（Kira 机面、真人面还是求职各轮面试）；准备 4–5 个能套用的经历故事并用 STAR 写成要点；把自我介绍、Why this program / company、职业规划、优缺点和反问这几道必考题准备好；最后按真实计时开口练、录下来听，或者用 AI 模拟面试拿到逐句反馈。",
    d: "英文面试怎么准备：先搞清面试形式，准备 4–5 个能套用的经历故事，用 STAR 结构说清楚，再在时间压力下练。樱答（Yingda）提供按专业和岗位整理的英文面试题库和 AI 模拟面试。",
    h1: "英文面试怎么准备", lead: "不管是硕士申请面试还是海外求职面试，英文面试拼的不是口语多漂亮，而是能不能在有限时间里把一件事讲清楚。下面是樱答整理的准备步骤。",
    secs: [["1. 先确认面试形式", ["Kira 等录像机面：准备约 30 秒、作答 60–90 秒、只录一次、不会追问。", "真人面（Zoom 或现场）：15–45 分钟，会顺着你的回答追问简历细节。", "求职面试：HR 初筛、行为面、专业或案例面、hiring manager 面，外企常有 Online Assessment。"]],
      ["2. 准备 4–5 个经历故事", ["挑最能证明你能力的经历：一次带团队、一次解决难题、一次失败、一次说服别人、一次用数据做决定。", "每个故事用 STAR 写成要点：情境（Situation）、任务（Task）、你的行动（Action）、结果（Result，尽量有数字）。", "同一个故事可以回答很多题，换个开头和结尾就行。"]],
      ["3. 必考题先准备", ["一分钟自我介绍；为什么选这个项目或公司；职业规划；最大的优点和缺点；最后的反问。"]],
      ["4. 在时间压力下练", ["对着计时说，录下来听：有没有超时、有没有「um」太多、结论是不是在第一句。", "用樱答练：每题按真实时间计时，答完打分并标出要改的句子。"]]],
    faq: [["英文不够流利怎么办？", "面试官更看重内容清楚。用简单句、结论先行，比用复杂词更好。"], ["要不要背稿？", "不要背整段。背要点和关键词，用自己的话说；背诵感在机面里很明显。"], ["有没有免费题库？", "有。樱答的留学面和求职面题库都可以免费看：mianshi.cherrypick.cc/liuxue 和 /qiuzhi。"]] },
  "mianshi-yingyu": {
    t: "面试英语常用表达：开场、讲经历、争取思考时间、反问 | 樱答", kw: "面试英语,面试常用英语,英语面试常用句,面试英语口语,英文面试表达,面试英语自我介绍",
    q: "英文面试有哪些常用表达？",
    ans: "最常用的是五类句子：开场和自我介绍（I'm currently studying … at …）、讲经历和结果（What I did first was … As a result …）、需要思考时间（Let me take a second to think）、讲缺点（One thing I've been working on is …）、收尾和反问（What are the biggest challenges for this team?）。句子骨架可以背，中间内容要换成自己的经历。",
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
    q: "Kira 面试是什么？怎么准备？",
    ans: "Kira（Kira Talent）是港新和部分英美硕士项目用的录像机面：没有真人面试官，题目出现后准备约 30 秒、作答 60–90 秒，时间到自动提交，一般只录一次，常加一道限时书面题。准备方法：备好 4–5 个经历故事，每题按「结论 + 例子 + 收尾」在 55 秒左右说完，并按真实计时练几轮全真模拟。",
    d: "Kira 面试（Kira Talent）是很多港新商科硕士用的录像机面：题目出现后准备约 30 秒、作答 60–90 秒，只录一次，常加一道限时书面题。樱答（Yingda）有 Kira 通用题和各专业 Kira 题库，可以按真实计时做 5 题全真模拟。",
    h1: "Kira 面试是什么、怎么准备", lead: "Kira Talent 是一个异步视频面试平台：没有真人面试官，系统出题、你对着摄像头录答案，招生官之后再看。",
    secs: [["Kira 机面的形式", ["视频题：题目出现后有准备时间（常见约 30 秒）和作答时间（常见 60–90 秒），时间到自动提交，一般只能录一次。", "书面题：题目一直显示，没有准备时间，限时打字作答（常见约 5 分钟）。", "正式开始前通常有一道不计分的练习题，可以用来检查摄像头和麦克风。", "具体题数和时间以学校发来的邮件和 Kira 页面上的说明为准。"]],
      ["常见题型", ["自我介绍和 Why this program。", "经历题：失败、团队冲突、压力下完成任务。", "情景题：组员不干活、发现同学抄袭你会怎么做。", "观点题：你所在领域最近的新闻、行业趋势。", "脑洞题：用三个词形容自己、如果你是项目负责人会增加什么。"]],
      ["怎么准备", ["准备 4–5 个能套用的经历故事，比逐题背稿有用。", "每题按「结论 + 一个例子 + 一句收尾」说，练到 55 秒左右收尾，避免被截断。", "看摄像头、不念稿，光线在正面。", "用樱答的 Kira 模式练：按你申请地区的计时，只录一次，可以 5 题连考。"]]],
    faq: [["Kira 能重录吗？", "正式题一般不能重录，以 Kira 页面上的说明为准；练习题通常可以反复试。"], ["Kira 题目能提前知道吗？", "不能。各校题库每年都在扩充，同一题型会换说法出现，所以要练的是临场组织能力。"], ["樱答的 Kira 题是原题吗？", "不是。樱答按公开面经和 Kira 官方说明整理题型规律，用自己的话改写。"]] },
  "gangshuo-mianshi": {
    t: "港硕面试题有哪些、怎么准备？港大、港中文、港科大硕士面试高频题和 Kira 机面 | 樱答", kw: "港硕面试,港硕面试题,香港硕士面试,港大面试,港中文面试,港科大面试,港硕kira,港校面试,香港留学面试",
    d: "港硕面试一般是 Kira 机面、录屏视频或 Zoom 真人面，问题集中在自我介绍、为什么选这个项目、职业规划、专业问题和简历经历。樱答按港校项目整理了高频题，可以限时模拟并逐句批改。",
    h1: "港硕面试题有哪些，怎么准备？", q: "港硕面试会问什么？",
    ans: "港硕面试最常问五类题：自我介绍、为什么选这个项目和香港、毕业后的职业规划、和专业相关的观点题，以及简历上某段经历的细节。形式多是 Kira 机面（看题后准备约 30 秒、作答约 60 秒、只录一次）、录屏视频或 Zoom 面试，具体以学校邮件为准。准备方法：每类题写好要点而不是全文，按真实计时开口练，再根据反馈改。",
    lead: "下面按题型列出港硕面试最常见的问题和答题要点。樱答收录了港大、港中文、港科大、理大、城大的授课型硕士项目，选中项目后可以按项目和你的简历生成 7 道定制题。",
    secs: [["港硕面试最常见的 5 类题", ["自我介绍：60 秒讲清你是谁、最相关的一段经历、为什么申请这个项目。", "Why this program / Why Hong Kong：说出项目里只有它有的东西（课程、方向、实践项目），而不是排名和城市。", "职业规划：毕业后想做的具体岗位或行业，和这个项目怎样帮你过去。", "专业观点题：例如金融类会问最近的市场事件，传媒类会问一个你喜欢的媒体作品，答题要有观点和理由。", "简历追问：挑一段经历问你具体做了什么、遇到什么困难、结果是什么，要准备好数字和细节。"]],
      ["Kira 机面和真人面怎么区别准备", ["Kira 机面：练的是时间感，30 秒想好结构，60 秒说完三点，不能重录，所以要多做计时练习。", "录屏视频：一次录几道题，注意镜头、光线和收音，答案同样要有结构。", "Zoom 真人面：会根据你的回答追问，所以每段经历都要能往下讲两层。"]],
      ["怎么用樱答练港硕面试", ["在留学面里选「香港」，按学校和学科找到你的项目。", "上传简历，生成这个项目的 7 道定制题和练习提纲。", "切换 Kira 机面或真人面模式练习，看分数和要改的句子，改完重答。", "面试前生成一页面试小抄，打印出来最后过一遍。"]]],
    faq: [["港硕都要面试吗？", "不是。很多港校授课型硕士只看材料，也有不少项目会发面试邀请，是否面试和面试形式以项目官网和录取邮件为准。"], ["港硕 Kira 面试可以重录吗？", "通常不能重录，准备时间和作答时间都有限制，每道题只有一次机会，具体以学校的说明为准。"], ["港硕面试要准备多久？", "一般建议面试前一到两周开始，每天练几道题、按真实计时开口，比面试前一天突击背稿有效。"], ["樱答的港硕题目是真题吗？", "不是原题。樱答按公开面经里反复出现的题型规律改写，并结合项目官网介绍出题，学校实际题目以面试为准。"]] },
  "yingguo-shuoshi-mianshi": {
    t: "英国硕士要面试吗？英国授课型硕士面试形式、常见问题和准备方法 | 樱答", kw: "英国硕士面试,英国留学面试,英国硕士要面试吗,UCL面试,LSE面试,帝国理工面试,英国商学院面试,英国研究生面试",
    d: "大多数英国授课型硕士只审材料、不面试；部分商学院、金融和管理类项目，以及一些竞争激烈的项目会要求录屏视频、Kira 机面或线上面试。常见问题是申请动机、职业规划、简历经历和专业观点。",
    h1: "英国硕士要面试吗？要面试的话会问什么？", q: "英国硕士要面试吗？",
    ans: "大多数英国授课型硕士不面试，只看申请材料。部分项目会要求面试，常见于商学院、金融和管理类项目，以及申请人很多的项目，形式有录屏视频（如 Kira）和线上真人面试。会被问到的通常是：为什么申请这个项目和英国、毕业后的职业规划、简历上的经历和一道和专业相关的观点题。是否面试以项目官网和录取邮件为准。",
    lead: "英国硕士面试的时间通常比较短，问题也比较固定，所以提前把几类高频题练熟很有用。樱答收录了牛津、剑桥、UCL、LSE、帝国理工等英国院校的硕士项目。",
    secs: [["英国硕士面试常见问题", ["Why this programme / Why the UK：说出课程设置、研究方向或实践机会里吸引你的具体一两点。", "Career goals：短期想做的岗位和长期方向，和项目的关系。", "Tell me about your experience：挑一段实习或项目，讲清你的角色、行动和结果。", "专业或商业观点题：例如一个你关注的行业趋势、一家你欣赏的公司。", "Any questions for us：准备一两个关于课程和职业发展的问题。"]],
      ["准备方法", ["先查清楚你的项目是否面试、什么形式，以邮件和官网为准。", "每类题写 3 个要点，用英文开口练，不要背全文。", "录屏面试多练几遍计时，线上真人面试要准备好被追问的细节。"]]],
    faq: [["英国一年制硕士面试难吗？", "多数面试时间不长，考察的是动机是否清楚、英语表达是否流利，把高频题练熟就能应对。"], ["英国硕士面试会考专业知识吗？", "有些项目会问和专业相关的观点或简单的专业问题，商科常问行业和公司，工科可能问做过的项目。"], ["怎么练英国硕士面试？", "在樱答留学面里选「英国」，找到你的项目，上传简历生成定制题，按真实计时练习并看批改。"]] },
  "liuxue-mianshi-moni": {
    t: "留学面试模拟怎么做？硕士申请面试模拟练习方法和 AI 模拟面试 | 樱答", kw: "留学面试模拟,留学面试,模拟面试,硕士面试模拟,申请面试模拟,AI模拟面试,留学面试练习",
    d: "留学面试模拟要做到三点：用真实形式计时（Kira 机面或真人面）、题目贴近你申请的项目和你的经历、每次练完有具体的反馈和重答。樱答可以按项目和简历出题，限时作答、打分、追问并逐句批改。",
    h1: "留学面试模拟怎么做才有用？", q: "怎么做留学面试模拟？",
    ans: "有用的留学面试模拟要满足三个条件：第一，形式和真实面试一样（Kira 机面就严格计时、只录一次；真人面就要有追问）；第二，题目贴近你申请的项目和你的简历；第三，每次练完知道哪里扣分、怎么改，并且改完再答一遍。只对着题目背稿，或者只找人随便问几句，效果都不好。",
    lead: "下面是一套可以自己执行的模拟流程。用樱答可以把出题、计时、打分和批改都交给 AI，每天练 15 分钟就够。",
    secs: [["一套完整的模拟流程", ["面试前一到两周：按项目整理 10–15 道高频题，每题写 3 个英文要点。", "每天：随机抽 3–5 题，按真实计时开口作答并录音。", "每题练完：看反馈，找出最拖分的 2–3 句，改写后再答一遍。", "面试前三天：做一到两次全真模拟，中途不停、不重来。", "面试前一晚：看一页小抄，过一遍自我介绍和三个经历故事。"]],
      ["常见误区", ["背全文：一紧张就忘，听起来也不自然。", "只练会的题：面试里最常卡住的是没准备过的追问。", "不计时：真实面试的时间压力是最大的难点。"]]],
    faq: [["留学面试模拟要找机构吗？", "不一定。高频题和计时练习可以自己完成，AI 模拟面试可以随时练、反馈具体，适合每天少量多次。"], ["AI 模拟面试和真人模拟有什么区别？", "AI 可以随时练、不限次数地重答，并逐句指出问题；真人模拟更接近真实互动。比较好的做法是平时用 AI 练，面试前找人做一次全真模拟。"], ["樱答的模拟面试免费吗？", "注册后有免费体验次数，留学面送 5 次打分，正好做一套 Kira 全真模拟。"]] },
  "qunmian": {
    t: "群面（无领导小组讨论）怎么准备？角色选择、常见题型和英文群面技巧 | 樱答", kw: "群面,无领导小组讨论,群面技巧,群面怎么准备,英文群面,group interview,assessment centre,秋招群面,管培生群面",
    d: "群面（无领导小组讨论）看的是你在团队里的思考和沟通，而不是谁说得最多。准备要点：熟悉常见题型（排序、资源分配、方案设计、开放讨论），想好自己适合的角色，练习用两三句话提出有结构的观点，并学会推动讨论和总结。",
    h1: "群面（无领导小组讨论）怎么准备？", q: "群面怎么表现才好？",
    ans: "群面里表现好的人通常做到了四件事：一开始帮小组明确目标和时间分配；发言有结构，一次讲清一个观点和理由；会接住别人的观点并推进讨论；最后能帮小组形成结论。不要抢话、不要否定别人、也不要一直沉默。角色上不一定要当 leader，计时、记录、总结做得好同样加分。",
    lead: "国内大厂、快消管培生和外企的评估中心（assessment centre）都常用群面。樱答求职面的「国内秋招通用（群面与 HR 面）」和快消管培生题库里有相关练习。",
    secs: [["群面常见题型", ["排序题：比如给出 10 个因素，让小组排出最重要的 5 个。", "资源分配题：有限的预算或人手，怎么分给几个项目。", "方案设计题：为一个产品或活动设计推广方案。", "开放讨论题：对一个社会或商业话题给出小组结论。"]],
      ["每个阶段该做什么", ["读题时间：快速写下你的观点和两个理由，同时想好讨论框架。", "开场：建议先对齐目标、标准和时间，比直接抛观点更能体现组织能力。", "讨论中：用「我同意 A 的观点，再补充一点」接住别人，推动小组往结论走。", "总结：如果小组请你总结，按「结论 → 理由 → 风险或补充」来讲，控制在一分钟内。"]],
      ["英文群面的常用表达", ["Shall we spend the first two minutes agreeing on our criteria?", "Building on what Lisa said, I think we should also consider cost.", "We have five minutes left. Can we try to reach a decision?", "To sum up, our team recommends option B, mainly because…"]]],
    faq: [["群面一定要当 leader 吗？", "不一定。leader 如果组织不好反而扣分。做好计时、记录或总结，并给出有质量的观点，同样能拿高分。"], ["群面说得少会被淘汰吗？", "发言次数不是关键，关键是每次发言有没有推动讨论。两三次有结构的发言比十次重复别人的话更好。"], ["怎么练群面？", "可以先在樱答练「国内秋招通用」题库里的群面相关问题，熟悉表达；再找同学按真实题目做几次限时讨论。"]] },
  "dachang-mianjing": {
    t: "大厂面经汇总：字节、腾讯、阿里、京东、百度、Google、Amazon、麦肯锡、高盛等面试流程和高频题 | 樱答", kw: "大厂面经,面经,字节面经,腾讯面经,阿里面经,京东面经,百度面经,外企面经,Google面试,Amazon面试,麦肯锡面试,高盛面试,投行面试",
    d: "樱答整理了国内大厂和外企、投行、咨询公司的面试流程（来自官方招聘页和公开报道，附来源）和按职位细分的高频题，每道题都写了面试官想听什么，可以直接限时练习。",
    h1: "大厂面经汇总：面试流程和高频题", q: "大厂面试一般怎么面？",
    ans: "大部分大厂校招的流程是：网申和简历筛选 → 在线测评或笔试（技术岗多为编程题）→ 2–3 轮业务或技术面试 → HR 面 → 录用。外企和投行常有录屏视频面试（如 HireVue）和终面日（Superday 或评估中心）。每家公司和每个职位都不同，下面每个公司页面都列了官方或公开报道里能查到的流程和来源。",
    lead: "点公司名可以看它的面试流程、考察重点和按职位分的高频题。题目按公开面经里反复出现的题型规律改写，不是公司原题。",
    secs: [["怎么用这些面经", ["先看流程，知道每一轮考什么，再按职位看题。", "每道题先自己限时答一遍，再看「面试官想听什么」。", "把最弱的几道题打印成小抄，面试前再练。"]]],
    extra: () => { const cos = YP_BANK.filter((f) => f.co); const g = (c) => cos.filter((f) => f.cat === c).map((f) => `<li><a href="/bank/${f.id}">${H(f.name)}</a>：${H(f.who)}（${f.qs.length} 道题${f.roles ? "，" + f.roles.length + " 个职位" : ""}）</li>`).join(""); return `<section class="wrap band"><h2 class="h2">国内公司</h2><ul class="laws">${g("cocn")}</ul></section><section class="wrap band"><h2 class="h2">外企、投行和咨询</h2><ul class="laws">${g("cous")}</ul></section>`; },
    faq: [["这些面经是真题吗？", "不是原题。流程部分来自官方招聘页和公开报道并附来源，题目按公开面经里反复出现的题型规律改写。"], ["面经多久更新一次？", "每个公司页面都标了核对的年月，校招季前会重新核对官方信息。"], ["没有我想面的公司怎么办？", "在樱答求职面里贴上岗位 JD，AI 会标出这个岗位最看重的 3 个能力并出 5 道定制题。"]] },
  "hirevue": {
    t: "HireVue 视频面试怎么准备？AI 视频面试常见问题、时间限制和练习方法 | 樱答", kw: "HireVue,HireVue面试,视频面试,AI视频面试,录屏面试,one-way interview,投行HireVue,外企视频面试",
    d: "HireVue 这类单向视频面试会给出题目，给你一段准备时间，然后录下限定时长的回答，常用于投行、咨询、外企的初筛。准备要点：熟悉行为题和动机题、按真实计时练习、注意镜头和声音、回答要有结构。",
    h1: "HireVue 视频面试怎么准备？", q: "HireVue 面试是什么，怎么准备？",
    ans: "HireVue 是一种单向视频面试：屏幕上出现题目，你有一段准备时间，然后对着镜头录下回答，没有真人和你对话。常见设置是准备几十秒、作答一到三分钟，有的题只能录一次，具体以邀请邮件为准。准备方法：把行为题（团队合作、困难、领导力）和动机题（为什么这家公司、这个岗位）各准备好故事；按真实计时反复练；检查镜头、光线和网络。",
    lead: "投行、咨询公司和很多外企的初筛都会用 HireVue 或类似的视频面试。樱答的求职面可以按岗位或 JD 出题，并按限时方式练习。",
    secs: [["HireVue 常见题型", ["Tell me about yourself / Walk me through your resume。", "Why this firm? Why this role? Why this division?", "行为题：Tell me about a time you worked in a team / faced a challenge / led others。", "岗位题：投行常问一笔最近的交易或市场观点，咨询会问一个简单的商业问题。"]],
      ["录制时注意", ["看镜头而不是看屏幕上的自己。", "光线在脸的正前方，背景干净，提前测试麦克风。", "开头直接给结论，再讲两三个支撑点，最后一句收回到岗位。", "时间到之前收尾，不要被截断在半句话。"]]],
    faq: [["HireVue 能重录吗？", "看公司设置，有的题允许重录一次，有的只能录一次，邀请邮件和系统说明里会写清楚。"], ["HireVue 会用 AI 打分吗？", "不同公司的用法不一样，以公司说明为准。无论如何，内容清楚、有结构、表达自然都是最重要的。"], ["怎么练 HireVue？", "在樱答求职面里选岗位或贴 JD，用限时作答模式练，每题看打分和要改的句子，再重答一遍。"]] },
  "yingwen-ziwojieshao": {
    t: "英文面试自我介绍怎么说？1 分钟英文自我介绍结构和范例（留学申请和求职）| 樱答", kw: "英文自我介绍,英文面试自我介绍,面试自我介绍英文,tell me about yourself,英语自我介绍,一分钟英文自我介绍,留学面试自我介绍",
    d: "英文面试自我介绍控制在 60–90 秒，按「现在 → 过去 → 将来」三段讲：我是谁（专业和一个标签）、一两段最相关的经历和结果、为什么来申请这个项目或岗位。不要背简历，也不要讲家庭和爱好开头。",
    h1: "英文面试自我介绍怎么说？", q: "英文面试的自我介绍应该说什么？",
    ans: "英文面试自我介绍最好控制在 60–90 秒，用三段式：第一句说你是谁（现在的专业或身份 + 一个能让人记住的标签）；中间讲一两段和这个项目或岗位最相关的经历，带上结果或数字；最后说为什么申请这个项目或岗位，以及你想在这里做什么。不要逐条念简历，也不要从家乡和爱好讲起。",
    lead: "自我介绍几乎是每场面试的第一题，也决定了面试官接下来问什么。下面给出结构和一段可以改写的范例。",
    secs: [["三段式结构", ["Present：I'm a final-year economics student at … , and I'm most interested in … .", "Past：Last summer I interned at … , where I … , which led to … .", "Future：That's why I'm applying for … — I want to … ."]],
      ["一段可以改写的范例（硕士申请）", ["I'm a final-year finance student at [university], and I'm especially interested in how data is changing investment research.", "Last summer I interned at a securities firm, where I built a simple model to screen consumer stocks; two of my picks were included in the team's weekly report.", "That's why I'm applying to this programme: the fintech track and the industry project would help me move into quantitative research after graduation."]],
      ["常见问题", ["太长：超过两分钟面试官会走神。", "太泛：「I am hardworking and passionate」没有证据。", "和后面的问题脱节：自我介绍里提到的经历，要准备好被追问。"]]],
    faq: [["英文自我介绍要背下来吗？", "建议记要点不背全文。背稿一紧张容易卡住，听起来也像念稿。"], ["求职和留学申请的自我介绍有什么不同？", "结构一样，最后一段不同：留学申请讲为什么选这个项目，求职讲为什么想要这个岗位、能带来什么。"], ["怎么练自我介绍？", "在樱答里选你的项目或岗位，第一题通常就是自我介绍，限时说完后看批改，改完再说一遍。"]] },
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
  const body = `<section class="wrap pagehead"><p class="crumb"><a href="/">樱答</a> / ${H(T.h1)}</p><h1>${H(T.h1)}</h1>${T.ans ? `<div class="ans"><p class="ans-q">${H(T.q || T.h1)}</p><p>${H(T.ans)}</p></div>` : ""}<p class="lead">${H(T.lead)}</p><p><a class="btn btn-cherry" href="/app#/signup">${k === "en" ? "Start practising" : "免费开始练习"}</a></p></section>
${T.extra ? T.extra() : ""}${T.secs.map(([h, ps]) => `<section class="wrap band"><h2 class="h2">${H(h)}</h2><ul class="laws">${ps.map((x) => `<li>${H(x)}</li>`).join("")}</ul></section>`).join("")}
<section class="wrap band"><h2 class="h2">${k === "en" ? "FAQ" : "常见问题"}</h2><dl class="faq">${T.faq.map(([q, a]) => `<dt>${H(q)}</dt><dd>${H(a)}</dd>`).join("")}</dl></section>
<section class="wrap band"><h2 class="h2">${k === "en" ? "More" : "相关页面"}</h2><ul class="laws">${Object.entries(YP_TOPICS).filter(([x]) => x !== k).map(([x, t]) => `<li><a href="/${x}">${H(t.h1)}</a></li>`).join("")}<li><a href="/liuxue">留学面题库</a> · <a href="/qiuzhi">求职面题库</a> · <a href="https://kouyu.cherrypick.cc/">樱说：AI 英语口语陪练</a></li></ul></section>`;
  const ld = [ORG_LD(url), { "@context": "https://schema.org", "@type": "WebPage", name: T.h1, url: o + "/" + k, description: T.d, inLanguage: k === "en" ? "en" : "zh-CN", isPartOf: { "@type": "WebSite", name: "樱答 Yingda", url: o + "/" } },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: (T.ans ? [[T.q || T.h1, T.ans], ...T.faq] : T.faq).map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }];
  return ypPage(url, { title: T.t, desc: T.d, path: "/" + k, body, active: "", ld, kw: T.kw, lang: k === "en" ? "en" : "zh-CN" });
}
