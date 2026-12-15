// 留学面首页：Kira / 真人面切换后，整块内容跟着变；真人面按钮能开一道真人面题
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const OUT=process.argv[2]||'/tmp/gs';require('fs').mkdirSync(OUT,{recursive:true});
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--host-resolver-rules=MAP mianshi.cherrypick.cc 127.0.0.1:8787']});
 const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://mianshi.cherrypick.cc/app#/signup');await p.waitForTimeout(600);await p.fill('#aEm','m'+Date.now()+'@t.com');await p.fill('#aPw','123456');await p.click('#aGo');await p.waitForTimeout(1500);
 await p.goto('http://mianshi.cherrypick.cc/app#/home/ap');await p.waitForTimeout(1200);
 const st=async()=>p.evaluate(()=>({now:document.querySelector('.mnow b')?.textContent,kiraBtn:!!document.querySelector('#mockGo'),liveBtn:!!document.querySelector('#liveGo'),pressed:document.querySelector('.mpill [aria-pressed=true]')?.textContent,sec:[...document.querySelectorAll('.sec-h span')].map(x=>x.textContent).pop()}));
 let s=await st();ok(s.now==='Kira 机面'&&s.kiraBtn&&!s.liveBtn&&/Kira/.test(s.sec),'kira state '+JSON.stringify(s));
 await p.screenshot({path:OUT+'/mode-kira.png'});
 await p.click('.mpill [data-mode=live]');await p.waitForTimeout(400);
 s=await st();ok(s.now==='真人面'&&!s.kiraBtn&&s.liveBtn&&s.pressed==='真人面'&&/真人面/.test(s.sec),'live state '+JSON.stringify(s));
 await p.screenshot({path:OUT+'/mode-live.png'});
 await p.click('#liveGo');await p.waitForTimeout(800);
 const r=await p.evaluate(()=>({open:!document.querySelector('#room').classList.contains('hide'),mode:YPT.iv&&YPT.iv.it.mode}));ok(r.open&&r.mode==='live','liveGo opens live question '+JSON.stringify(r));
 await p.screenshot({path:OUT+'/mode-live-room.png'});
 // 返回按钮：首页 → 专业题单 → 返回 回到首页；直接打开「我的」→ 返回 去首页
 await p.goto('http://mianshi.cherrypick.cc/app#/home/ap');await p.waitForTimeout(1000);
 ok(!(await p.$('.backbar')),'no back bar on home');
 await p.goto('http://mianshi.cherrypick.cc/app#/field/ap-fin');await p.waitForTimeout(1000);
 ok(!!(await p.$('.backbar [data-goback]')),'back bar on field');await p.screenshot({path:OUT+'/back-field.png'});
 await p.click('.backbar [data-goback]');await p.waitForTimeout(1000);ok(/#\/home/.test(p.url()),'back -> '+p.url());
 const n=await c.newPage();await n.goto('http://mianshi.cherrypick.cc/app#/me');await n.waitForTimeout(1200);await n.click('.backbar [data-goback]');await n.waitForTimeout(800);ok(/#\/home\/(ap|job)/.test(n.url()),'fresh back -> home '+n.url());
 const q=await c.newPage();await q.goto('http://mianshi.cherrypick.cc/pricing');await q.waitForTimeout(500);ok(!!(await q.$('.pubback a')),'pricing has back link');
 console.log('errors',JSON.stringify(errs));await b.close()})();
