// 樱答端到端：公开页截图 + 注册 → 题库 → 打字作答 → 批改页 → 故障恢复 → Kira 模拟 → 我的
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const fs=require('fs');const OUT=process.argv[2]||'/tmp/shots';fs.mkdirSync(OUT,{recursive:true});
const setMode=m=>fs.writeFileSync('/tmp/mock_mode.json',JSON.stringify(m));
const U='http://mianshi.cherrypick.cc';
(async()=>{
 setMode({});
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--host-resolver-rules=MAP mianshi.cherrypick.cc 127.0.0.1:8787','--unsafely-treat-insecure-origin-as-secure=http://mianshi.cherrypick.cc','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 const errs=[];
 const mk=async(w,h,mobile)=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:mobile?2:1,isMobile:!!mobile,hasTouch:!!mobile,permissions:['microphone']});const p=await c.newPage();p.on('pageerror',e=>errs.push('PAGEERROR '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text())});return p};
 const shot=async(p,n,full=true)=>{await p.waitForTimeout(300);await p.screenshot({path:`${OUT}/${n}.png`,fullPage:full})};
 // 公开页
 const d=await mk(1366,900);
 for(const [n,u] of [['p-home','/'],['p-liuxue','/liuxue'],['p-field','/bank/ap-mkt'],['p-pricing','/pricing'],['p-faq','/faq']]){await d.goto(U+u);await shot(d,n)}
 const m=await mk(390,844,true);
 for(const [n,u] of [['m-home','/'],['m-field','/bank/job-consult'],['m-pricing','/pricing']]){await m.goto(U+u);await shot(m,n)}
 // App：手机
 await m.goto(U+'/app');await m.evaluate(()=>{localStorage.setItem('nosr',String(Date.now()));localStorage.setItem('kbd','1')});
 await m.goto(U+'/app#/q/ap-fin/1');await m.waitForTimeout(500);await shot(m,'a1-signup');
 await m.fill('#aEm','m'+Date.now()+'@test.com');await m.fill('#aPw','123456');await m.click('#aGo');await m.waitForTimeout(1500);
 await shot(m,'a2-room-ready',false);
 await m.click('#rGo');await m.waitForTimeout(800);await shot(m,'a3-room-prep',false);
 await m.click('#rSkip').catch(()=>{});await m.evaluate(()=>{const it=YPT.iv;});
 // Kira 模式没有跳过按钮：直接调 ivAnswer 的按钮不可见时等待太久，改成把准备时间缩短
 await m.waitForTimeout(300);
 const ph=await m.evaluate(()=>YPT.iv.phase);console.log('phase after prep click',ph);
 if(ph==='prep'){await m.evaluate(()=>{YPT.iv.it.prep=1});}
 await m.waitForFunction(()=>YPT.iv.phase==='answer',null,{timeout:40000});
 await m.fill('#rInp','I want to study this program because Hong Kong is a international financial center and the program is very famous. Last summer I interned at a securities company, I did many research about the industry. In the future I want to work in finance.');
 await shot(m,'a4-room-answer',false);
 // 故障 1：评分缺 fix
 setMode({score:'zero_nofix'});await m.click('#rDone');await m.waitForTimeout(2500);
 console.log('after zero_nofix:',await m.evaluate(()=>({phase:YPT.iv.phase,st:document.querySelector('#rSt').innerText,inp:document.querySelector('#rInp').value.slice(0,30),hist:YPT.D.ap.hist.length})));
 await shot(m,'a5-score-incomplete',false);
 // 故障 2：AI 500
 setMode({score:'fail'});await m.click('#rDone');await m.waitForTimeout(6000);
 console.log('after fail:',await m.evaluate(()=>({phase:YPT.iv.phase,st:document.querySelector('#rSt').innerText.slice(0,80),hist:YPT.D.ap.hist.length})));
 // 正常
 setMode({});await m.click('#rDone');await m.waitForTimeout(2500);
 console.log('after ok:',await m.evaluate(()=>({phase:YPT.iv.phase,hist:YPT.D.ap.hist.length,hash:location.hash})));
 await shot(m,'a6-report');
 await m.click('.fx>li:first-child [data-peek]');await m.waitForTimeout(1200);await shot(m,'a7-report-peek',false);
 // 再答一遍
 await m.click('#again');await m.waitForTimeout(300);await m.click('#rGo');await m.evaluate(()=>{YPT.iv.it.prep=1});
 await m.waitForFunction(()=>YPT.iv.phase==='answer',null,{timeout:40000});
 await m.fill('#rInp','I want to join this program because of its Fintech track. Last summer I interned at a securities firm and wrote two reports on the consumer sector.');
 await m.click('#rDone');await m.waitForTimeout(2500);await shot(m,'a8-report2',false);
 // 首页 / 题单 / 新建项目 / 模拟
 await m.goto(U+'/app#/home/ap');await m.waitForTimeout(1200);await shot(m,'a9-home-ap');
 await m.goto(U+'/app#/field/ap-ba');await m.waitForTimeout(800);await shot(m,'a10-field');
 await m.goto(U+'/app#/new/ap');await m.waitForTimeout(800);await m.fill('#pSchool','HKU');await m.fill('#pProg','MSc in Finance');await m.$eval('#pCvBox details',d=>d.open=true);await m.fill('#pCv','BA Economics. Intern at a securities firm.');await m.click('#pGo');await m.waitForTimeout(2500);await shot(m,'a11-aha');
 await m.click('a.btn-cherry');await m.waitForTimeout(800);await shot(m,'a12-prog');
 await m.goto(U+'/app#/home/job');await m.waitForTimeout(1200);await shot(m,'a13-home-job');
 await m.goto(U+'/app#/new/job');await m.waitForTimeout(600);await m.fill('#jRole','Data Analyst Intern');await m.fill('#jJd','We need strong SQL skills, you will present findings to stakeholders and run A/B testing on our product. '.repeat(2));await m.click('#jGo');await m.waitForTimeout(2500);await shot(m,'a14-jd-aha');
 await m.goto(U+'/app#/me');await m.waitForTimeout(1200);await shot(m,'a15-me');
 await m.goto(U+'/app#/rec');await m.waitForTimeout(1200);await shot(m,'a16-rec');
 // Kira 模拟（只跑一题确认流程能走）
 await m.goto(U+'/app#/mock');await m.waitForTimeout(800);await shot(m,'a17-mock-room',false);
 // 桌面 App
 const d2=await mk(1366,900);await d2.goto(U+'/app');await d2.evaluate(()=>{localStorage.setItem('nosr',String(Date.now()));localStorage.setItem('kbd','1')});
 await d2.goto(U+'/app#/signup');await d2.fill('#aEm','d'+Date.now()+'@test.com');await d2.fill('#aPw','123456');await d2.click('#aGo');await d2.waitForTimeout(1500);await shot(d2,'d1-home');
 await d2.goto(U+'/app#/q/job-core/2');await d2.waitForTimeout(1000);await shot(d2,'d2-room',false);
 await d2.click('#rGo');await d2.evaluate(()=>{YPT.iv.it.prep=1});await d2.waitForFunction(()=>YPT.iv.phase==='answer',null,{timeout:40000});
 await d2.fill('#rInp','Last year in my group project one teammate stopped replying so I set up a call and split the tasks again and we finished on time.');await d2.click('#rDone');await d2.waitForTimeout(2500);await shot(d2,'d3-report');
 console.log('ERRORS:',errs.length?errs.join('\n'):'none');
 await b.close();
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
