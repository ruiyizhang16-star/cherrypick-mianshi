// 假 Gemini（樱答测试用）：评分、转写、简历出题、JD 出题、提纲都返回固定格式。/tmp/mock_mode.json 可切换故障
const http=require('http'),fs=require('fs');
const mode=()=>{try{return JSON.parse(fs.readFileSync('/tmp/mock_mode.json','utf8'))}catch(e){return {}}};
const GOOD=`SCORE: 6
VERDICT: 听完我记得你在券商实习过，但没听出你为什么非读这个项目不可。
CHECK: prog=no; fit=yes; goal=yes; give=no; point=yes; example=yes; result=no; s=yes; t=yes; a=yes; r=no; now=yes; acad=no; exp=yes; view=yes; why=yes; ex=no; link=no; clar=no; str=yes; num=no; rec=yes; prob=yes; how=yes; res=no; present=yes; past=yes; future=yes
NOTE1: 你说了「the program is very famous」，换成竞争对手的名字也成立。点出一门课：the Fintech track。
NOTE2: 「I interned at a securities company」和项目连起来了，再补一句你做了什么：I wrote two sector reports.
NOTE3: 目标说到了 finance，但太宽，落到岗位：equity research analyst。
NOTE4: 没说你能给同学带来什么，加一句：I can share what I learned covering Chinese consumer stocks.
GOOD: 开头第一句直接回答了问题。
Q1: Hong Kong is a international financial center
HINT1: 冠词和元音开头的词
BETTER1: Hong Kong is an international financial center.
MEANING1: 香港是国际金融中心
Q2: I did many research about the industry
HINT2: research 是不可数名词，而且这句没有内容
BETTER2: I wrote two reports on the consumer sector.
MEANING2: 我写了两份消费行业的报告
Q3: In the future I want to work in finance
HINT3: 太宽，面试官会追问哪个方向
BETTER3: I want to start as an equity research analyst covering consumer stocks.
MEANING3: 我想从消费行业的研究员做起
NEXT: 把「the program is very famous」换成一门具体的课，再说它补你哪块短板。
REWRITE: I want to join this program because of its Fintech track and the industry project with local banks. Last summer I interned at [securities company], where I wrote two reports on the consumer sector, and one was sent to clients. But I realised I lack [the skill this course teaches]. After graduating, I want to start as an equity research analyst covering consumer stocks in Hong Kong.
FOLLOWUP: Which course in our program do you think will be the hardest for you, and why? | 你觉得项目里哪门课对你最难？为什么？`;
const PROG=`SCHOOL: HKU
PROGRAM: MSc in Finance
FOCUS1: Quantitative skills | 量化能力 | strong quantitative background
FOCUS2: Industry exposure | 行业经验 | industry project
FOCUS3: Global outlook | 国际视野 | global financial markets
BG1: BA Economics, Shandong University
BG2: Intern at a securities firm, wrote 2 consumer sector reports
BG3: Python and Excel modelling
BG4: -
Q1: Please introduce yourself in one minute. | 请用一分钟介绍你自己。 | i
O1: Economics student; securities internship with 2 reports; why this program | 先说最相关的实习
Q2: Why HKU's MSc in Finance? | 为什么选港大金融硕士？ | w
O2: industry project; quant training; goal | 点出一个具体课程
Q3: Why study in Hong Kong? | 为什么来香港？ | w
O3: bridge market; career goal; network | 联系职业目标
Q4: Tell me about your consumer sector reports. | 讲讲你的消费行业报告。 | b
O4: what you analysed; method; result | 说出数字
Q5: How did you use Python in your internship? | 你实习时怎么用 Python？ | b
O5: task; code; time saved | 说清节省了多少时间
Q6: How will rising rates affect consumer stocks? | 加息会怎样影响消费股？ | o
O6: discount rate; spending; your view | 讲清机制
Q7: What is your career plan? | 你的职业规划是什么？ | w
O7: ER analyst; consumer coverage; long term | 具体到岗位`;
const SHEET=`PITCH: Economics grad, Fudan; Quant intern at a hedge fund, built a momentum backtest; Want deeper financial engineering training; Goal: quant researcher in Hong Kong
WHY: Fintech and derivatives courses match my backtest work; Industry project with banks; Hong Kong as Asia's finance hub
STORY1: Momentum backtest | Hedge fund needed faster signal tests | Built Python backtest pipeline, cleaned 10 years of data | Cut test time from 2 days to 3 hours | 适合第 4、5 题
STORY2: Group research report | 4-person course project on bank stocks | Led the valuation model and split tasks | Grade A, (add: any number) | 适合第 2、7 题
STORY3: Learning C++ fast | Needed C++ for a pricing class | Studied 2 hours a day, asked TA weekly | (add: result) | 适合第 6 题
A1: Fudan econ; hedge fund backtest; why MFE | 控制在 60 秒内
A2: fintech courses; industry project; link to backtest | 说出一门具体课程
A3: Asia hub; network; long-term career | 别只说排名
A4: problem; my pipeline; 2 days to 3 hours | 数字要说出来
A5: team conflict; how I split tasks; result | 讲自己做了什么
A6: define momentum; one risk; my view | 先给结论
A7: quant researcher; skills gap; how program fills it | 短期和长期分开说
ASK1: What do your most successful students do in the first term? | 优秀学生第一学期都在做什么？
ASK2: How does the industry project match students with companies? | 行业项目怎么匹配公司？
ASK3: What skills do you wish incoming students had? | 希望新生提前具备什么能力？
PHRASES: The main reason is...; What I learned from this was...; To give you a concrete example...; That's a great question, let me think for a second; In the long run, I hope to...
DONT: 不要背稿，说关键词; 别把简历从头念一遍; 别说不出项目的具体课程`;
const JD=`COMPANY: Acme
ROLE: Data Analyst Intern
SKILL1: SQL | SQL 能力 | strong SQL skills
SKILL2: Communication | 沟通 | present findings to stakeholders
SKILL3: Experimentation | 实验设计 | A/B testing
Q1: Why do you want to join Acme? | 你为什么想加入 Acme？
Q2: Tell me about a time you used SQL to answer a business question. | 讲一次你用 SQL 回答业务问题的经历。
Q3: Tell me about a time you presented findings to a non-technical audience. | 讲一次你给非技术人员讲结论的经历。
Q4: How would you design an A/B test for our onboarding flow? | 你会怎样为我们的注册流程设计 A/B 测试？
Q5: What would you do if the test result was flat? | 如果实验结果没有差异，你会怎么做？`;
http.createServer((req,res)=>{let b='';req.on('data',d=>b+=d);req.on('end',()=>{
 const m=mode();fs.appendFileSync('/tmp/mock_log.txt',req.url+' '+b.length+'\n');
 // 爱发电 query-order：订单放在 /tmp/afd_orders.json（数组）；检查签名格式
 if(req.url.startsWith('/api/open/query-order')){let j={};try{j=JSON.parse(b)}catch(e){}const crypto=require('crypto');const want=crypto.createHash('md5').update('tok123params'+j.params+'ts'+j.ts+'user_id'+j.user_id).digest('hex');
  res.writeHead(200,{'content-type':'application/json'});if(want!==j.sign)return res.end(JSON.stringify({ec:400005,em:'sign'}));
  let list=[];try{list=JSON.parse(fs.readFileSync('/tmp/afd_orders.json','utf8'))}catch(e){}const p=JSON.parse(j.params||'{}');return res.end(JSON.stringify({ec:200,data:{list:list.filter(o=>!p.out_trade_no||o.out_trade_no===p.out_trade_no)}}))}
 if(req.url.startsWith('/gtoken')){const q=new URLSearchParams(b);const g=m.g||{};fs.writeFileSync('/tmp/last_gtoken.txt',b);
  if(q.get('client_id')!=='gcid'||q.get('client_secret')!=='gsec'||q.get('code')!=='goodcode'||!/\/auth\/google\/cb$/.test(q.get('redirect_uri')||'')){res.writeHead(400,{'content-type':'application/json'});return res.end('{"error":"invalid_grant"}')}
  const e=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
  const idt=e({alg:'RS256'})+'.'+e({iss:'https://accounts.google.com',aud:g.aud||'gcid',sub:g.sub||'g123',email:g.email||'g@t.com',email_verified:g.ev??true,exp:Math.floor(Date.now()/1000)+3600})+'.sig';
  res.writeHead(200,{'content-type':'application/json'});return res.end(JSON.stringify({id_token:idt,access_token:'x'}))}
 if(req.url.startsWith('/emails')){fs.writeFileSync('/tmp/last_mail.json',b);res.writeHead(m.mail_fail?500:200,{'content-type':'application/json'});return res.end('{"id":"m1"}')}
 if(req.url.startsWith('/indexnow')){fs.writeFileSync('/tmp/last_indexnow.json',b);res.writeHead(200);return res.end('')}
 const send=t=>{res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(req.url.includes(':generateContent')?{candidates:[{content:{parts:[{text:t}]}}]}:{choices:[{message:{content:t}}]}))};
 if(b.includes('INTERVIEW CHEAT SHEET'))return send(SHEET);
 if(b.includes('practising the English expression'))return send(JSON.stringify({used:true,natural:true,comment_zh:'用得很自然。',better:'I pulled an all-nighter before my stats final.'}));
 if(b.includes('Seven questions'))return send(PROG);
 if(b.includes('Pick the 3 abilities'))return send(JD);
 if(b.includes('OUTLINE for practice'))return send('O: open with your internship; link to the Fintech track; end with your goal | 先讲最相关的经历');
 if(b.includes('Did they fix the problem'))return send('FIXED: yes\nCOMMENT: 冠词改对了，读起来很自然。');
 if(req.url.includes(':generateContent')){ if(m.stt_fail){res.writeHead(503);return res.end('{}')} return send(m.stt??'I want to study this program because Hong Kong is a international financial center and the program is very famous. Last summer I interned at a securities company, I did many research about the industry. In the future I want to work in finance.')}
 if(m.score==='fail'){res.writeHead(500);return res.end('{}')}
 if(m.score==='zero_nofix')return send('SCORE: 0\nCHECK: \nGOOD: \nNEXT: ');
 send(GOOD);
})}).listen(9999,()=>console.log('mock gemini :9999'));
