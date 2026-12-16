// 题库小抄：职位页「打印小抄」→ 只含该职位题 + 通用题；留学面按 Kira/真人面；新企业和工种能搜到；首页和题库页无大块空白
const {chromium}=require('playwright');const out=process.argv[2]||'/tmp/shots-bs';require('fs').mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--host-resolver-rules=MAP mianshi.cherrypick.cc 127.0.0.1:8787']});
let fail=0;const ok=(c,m)=>{console.log(c?'OK  ':'FAIL',m);if(!c)fail++};const U='http://mianshi.cherrypick.cc';
const p=await b.newPage({viewport:{width:1280,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(U+'/app#/signup');await p.fill('#aEm','bs'+Date.now()+'@test.com');await p.fill('#aPw','123456');await p.click('#aGo');await p.waitForTimeout(1500);
await p.goto(U+'/app#/field/co-nvidia/sw');await p.reload();await p.waitForTimeout(1500);
ok(/NVIDIA/.test(await p.textContent('h1')),'NVIDIA 专题页');
await p.click('a[href="#/bsheet/co-nvidia/sw"]');await p.waitForTimeout(800);
const t=await p.textContent('#cs');ok(/CUDA/.test(t)&&!/GPU 里功耗/.test(t),'小抄只含软件职位题 + 通用题');ok(/HackerRank/.test(t),'小抄含官方流程');
await p.screenshot({path:out+'/bs-co.png',fullPage:true});
await p.emulateMedia({media:'print'});await p.screenshot({path:out+'/bs-print.png',fullPage:true});ok(!(await p.isVisible('#sPrint')),'打印时隐藏按钮');await p.emulateMedia({media:'screen'});
await p.goto(U+'/app#/bsheet/ap-fin');await p.reload();await p.waitForTimeout(1500);ok(/Kira 机面题/.test(await p.textContent('#cs')),'留学面小抄默认 Kira 题');
await p.goto(U+'/app#/home/job');await p.reload();await p.waitForTimeout(1500);
for(const [q,want] of [['埃森哲','Accenture'],['芯片','芯片设计'],['跨境','跨境电商'],['比亚迪','比亚迪'],['PE','私募']]){await p.fill('#jobFind',q);await p.waitForTimeout(300);const h=await p.textContent('#jobHits');ok(h.includes(want),'搜「'+q+'」→ '+want)}
for(const u of ['/','/qiuzhi','/liuxue','/bank/job-esg','/bank/co-bain']){const r=await p.goto(U+u);ok(r.status()===200,'页面 '+u)}
ok(!errs.length,'无页面报错 '+errs.join('|'));
await b.close();console.log(fail?fail+' FAIL':'0 FAIL');process.exit(fail?1:0)})();
