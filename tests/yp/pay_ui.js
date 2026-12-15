// 付款回来自动到账提示 + 价格页 3 个方案 + 邀请 14 天 + 双轨会员兑换码
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const fs=require('fs'),http=require('http');const OUT=process.argv[2]||'/tmp/gs';
const post=(p,b,h={})=>new Promise((res,rej)=>{const d=JSON.stringify(b);const r=http.request({host:'127.0.0.1',port:8787,path:p,method:'POST',headers:{host:'mianshi.cherrypick.cc','content-type':'application/json',...h}},x=>{let s='';x.on('data',c=>s+=c);x.on('end',()=>{let j=null;try{j=JSON.parse(s)}catch(e){}res([x.statusCode,j])})});r.on('error',rej);r.write(d);r.end()});
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--host-resolver-rules=MAP mianshi.cherrypick.cc 127.0.0.1:8787']});
 const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await c.route(/ifdian\.net/,r=>r.fulfill({status:200,body:'<h1>afdian mock</h1>',contentType:'text/html'}));
 const em='pay'+Date.now()+'@t.com';
 await p.goto('http://mianshi.cherrypick.cc/app#/signup');await p.waitForTimeout(600);await p.fill('#aEm',em);await p.fill('#aPw','123456');await p.click('#aGo');await p.waitForTimeout(1500);
 await p.goto('http://mianshi.cherrypick.cc/app#/me');await p.waitForTimeout(1200);
 ok(/14 天/.test(await p.textContent('#view')),'invite text says 14 天');
 const inv=(await p.inputValue('#invL')).split('inv=')[1];
 await p.click('[data-buy="all"]');await p.waitForURL(/ifdian/);ok(/plan_id=p4/.test(p.url())&&p.url().includes('YP-'+inv+'-all'),'click 双轨 -> afdian '+p.url().slice(0,80));
 fs.writeFileSync('/tmp/afd_orders.json',JSON.stringify([{out_trade_no:'PAYUI'+Date.now(),status:2,plan_id:'p4',month:1,total_amount:'69.00',show_amount:'69.00',remark:'YP-'+inv+'-all',custom_order_id:'YP-'+inv+'-all'}]));
 await p.goBack();await p.waitForTimeout(1500);
 const otn=JSON.parse(fs.readFileSync('/tmp/afd_orders.json'))[0].out_trade_no;await post('/api/afdian/webhook',{ec:200,data:{type:'order',order:{out_trade_no:otn}}});
 await p.waitForFunction(()=>/已到账/.test(document.body.innerText),null,{timeout:20000}).then(()=>ok(true,'auto 已到账 message')).catch(()=>ok(false,'no 已到账 message'));
 await p.waitForTimeout(2500);await p.screenshot({path:OUT+'/pay-done.png'});
 ok(await p.evaluate(()=>!localStorage.getItem('yp_paying')),'paying flag cleared');
 // 后台生成双轨会员码并兑换
 const [s,j]=await post('/api/admin',{password:'testpw',action:'create',kind:'ypall30',count:1,days:30,cap:600,note:'claude-test'});
 const code=j&&(j.codes||[])[0];ok(s===200&&/^YP2-/.test(code||''),'admin ypall30 code '+(code||JSON.stringify(j)).slice(0,80));
 if(code){const tok=await p.evaluate(()=>localStorage.getItem('yp_tok')),dev=await p.evaluate(()=>localStorage.getItem('yp_dev'));const [s2,r]=await post('/api/yp/redeem',{tok,dev,code});ok(s2===200&&r.added.days===30&&r.added.lines.length===2,'redeem YP2 +30 both '+JSON.stringify(r&&r.added))}
 const q=await c.newPage();await q.goto('http://mianshi.cherrypick.cc/pricing');await q.waitForTimeout(600);const pt=await q.textContent('body');
 ok(/双轨会员/.test(pt)&&/求职版/.test(pt)&&!/冲刺卡|季卡|全家桶/.test(pt)&&/抖音/.test(pt)&&/各加 14 天/.test(pt),'pricing page 3 plans, 抖音, 14 天');await q.screenshot({path:OUT+'/pricing.png',fullPage:true});
 // 回题单：从题单页点开的题，报告页点「回题单」要回到题单（网址没变的情况）
 await p.evaluate(()=>{localStorage.setItem('nosr',String(Date.now()));localStorage.setItem('kbd','1')});
 await p.goto('http://mianshi.cherrypick.cc/app#/field/ap-fin');await p.waitForTimeout(1000);await p.click('[data-q="0"]');await p.waitForTimeout(500);
 await p.click('#rGo');await p.evaluate(()=>{YPT.iv.it.prep=1});await p.waitForFunction(()=>YPT.iv.phase==='answer',null,{timeout:40000});
 await p.fill('#rInp','I want to study finance because I interned at a securities firm last summer and wrote two industry reports.');await p.click('#rDone');
 await p.waitForFunction(()=>YPT.iv.phase==='report',null,{timeout:20000});await p.waitForTimeout(500);
 const before=p.url();await p.click('.rbar2 [data-back]');await p.waitForTimeout(1200);
 const st=await p.evaluate(()=>({room:document.querySelector('#room').classList.contains('hide'),list:!!document.querySelector('[data-q]'),best:document.querySelector('[data-q="0"] .bs b')?.textContent}));
 ok(before.endsWith('#/field/ap-fin')&&st.room&&st.list&&st.best!=='–','回题单 works from same-hash report: '+JSON.stringify(st));
 console.log('errors',JSON.stringify(errs));await b.close()})();
