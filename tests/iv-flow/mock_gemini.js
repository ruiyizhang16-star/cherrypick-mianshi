// 假 Gemini：读取 /tmp/mock_mode.json 决定返回什么
const http=require('http'),fs=require('fs');
const mode=()=>{try{return JSON.parse(fs.readFileSync('/tmp/mock_mode.json','utf8'))}catch(e){return {}}};
const PREP=`TITLE: Gen Z Coffee Habits
P1: Good morning everyone. Today I'll talk about how Gen Z students buy coffee on campus. First, let me show you why this matters.
W1: campus | CAM-pus | 校园; generation | gen-er-AY-tion | 一代
N1: 把长句拆短，加了开场引导语。
P2: We surveyed 200 students in one week. Sixty percent buy coffee every day. Most of them care about price more than brand.
W2: surveyed | sur-VEYED | 调查; percent | per-CENT | 百分比
N2: 保留了所有数字，用短句讲清楚。
P3: So what does this mean? Cafes should offer student discounts and a simple mobile app. That's our recommendation.
W3: recommendation | rec-om-men-DAY-tion | 建议
N3: 用设问句过渡到结论。
QA1: Why did you choose a survey instead of interviews? | 为什么用问卷而不是访谈？
QA2: How representative is your sample? | 你的样本有代表性吗？
QA3: What would you do differently next time? | 下次你会怎么改进？
QA4: How did you define Gen Z? | 你怎么定义 Z 世代？
QA5: Did price matter more for international students? | 价格对国际学生更重要吗？
QA6: What is the biggest limitation of your study? | 你研究最大的局限是什么？
OPEN: Raise your hand if you bought coffee today. Most of you, right? Today I'll show you what drives that choice.
CLOSE: To sum up, price and convenience win for Gen Z. Happy to take any questions.`;
const GOOD=`SCORE: 6
CHECK: a=yes; b=no; c=yes; d=yes; e=no; s=yes; t=yes; r=no
NOTE1: 讲到了背景。
NOTE2: 还缺具体数字。
NOTE3: 结构清楚。
NOTE4: 可以更具体。
NOTE5: 结尾可以更有力。
GOOD: 结构清楚，开头直接回答了问题。
Q1: I am very interesting in data
HINT1: interesting 和 interested 用法不同
BETTER1: I'm really interested in data.
MEANING1: 我对数据很感兴趣
Q2: I do many project
HINT2: 名词单复数
BETTER2: I've worked on many projects.
MEANING2: 我做过很多项目
Q3: so that is why
HINT3: 结尾太弱
BETTER3: That's why I'm excited about this role.
MEANING3: 这就是我对这个岗位感兴趣的原因
NEXT: 下次加一个具体数字。`;
http.createServer((req,res)=>{let b='';req.on('data',d=>b+=d);req.on('end',()=>{
 const m=mode();fs.appendFileSync('/tmp/mock_log.txt',req.url+'\n');
 if(req.url.includes(':generateContent')&&m.stt_fail){res.writeHead(503);return res.end('{}')}
 if(req.url.includes(':generateContent')&&m.stt_fail_n&&(global.__fc=(global.__fc||0)+1)<=m.stt_fail_n){res.writeHead(503);return res.end('{}')}
 if(req.url.includes(':generateContent')){ // 转写
  const t=m.stt??'I am very interesting in data and I do many project so that is why I apply';
  res.writeHead(200,{'content-type':'application/json'});return res.end(JSON.stringify({candidates:[{content:{parts:[{text:t}]}}]}))}
 let txt=GOOD;
 // Presentation 陪练的三种请求
 if(b.includes('the SPOKEN version'))txt=m.prep==='bad'?'TITLE: x\nP1: short':PREP;
 else if(b.includes('rehearsing ONE page'))txt=m.pres==='bad'?'SCORE: 0':'SCORE: 7\nGOOD: 结构清楚，开头很自然。\nTIP1: 第二句太长，拆成两句，比如 "Our goal was simple. We wanted more users."\nTIP2: 讲到数字时放慢，停半秒再说。\nPRON: analysis | an-AL-y-sis; customer | CUS-to-mer\nLINE: Let me walk you through our three key findings.';
 else if(b.includes('through the Q&A'))txt=m.pres==='bad'?'SCORE: 0':'SCORE: 6\nGOOD: 直接回答了问题。\nTIP: 加一个具体例子来支撑你的观点。\nBETTER: That is a great question. We chose a survey because it reached 200 students in one week. (add: response rate) Next time we would add interviews.';
 if(m.score==='zero_nofix')txt='SCORE: 0\nCHECK: \nGOOD: \nNEXT: ';
 if(m.score==='fail'){res.writeHead(500);return res.end('{}')}
 res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify({choices:[{message:{content:txt}}]}));
})}).listen(9999,()=>console.log('mock gemini :9999'));
