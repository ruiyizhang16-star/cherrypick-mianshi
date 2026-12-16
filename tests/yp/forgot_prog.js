// 樱答：忘记密码（邮箱验证码）+ 项目库搜索选择 → 生成定制题
// 用法：start.sh 起好服务后  node forgot_prog.js /tmp/shots
const {chromium}=(()=>{try{return require('playwright')}catch(e){return require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright')}})();
const fs=require('fs');const OUT=process.argv[2]||'/tmp/shots';fs.mkdirSync(OUT,{recursive:true});
const B='http://mianshi.cherrypick.cc';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--host-resolver-rules=MAP mianshi.cherrypick.cc 127.0.0.1:8787']});
 const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2})).newPage();
 const errs=[];p.on('pageerror',e=>errs.push('pageerror '+e.message));
 const em='fp'+Date.now()+'@test.cc';
 await p.goto(B+'/app#/signup');await p.fill('#aEm',em);await p.fill('#aPw','oldpass1');await p.click('#aGo');await p.waitForTimeout(1500);
 // 退出后走忘记密码
 await p.evaluate(()=>{localStorage.removeItem('yp_tok')});await p.goto(B+'/app#/login');await p.waitForTimeout(500);
 await p.click('a[href="#/forgot"]');await p.waitForTimeout(400);
 await p.fill('#fEm',em);await p.click('#fSend');await p.waitForTimeout(1200);
 console.log('sent:',await p.textContent('#fSent'),'| btn:',await p.textContent('#fSend'));
 await p.screenshot({path:OUT+'/f1-forgot.png'});
 const code=JSON.parse(fs.readFileSync('/tmp/last_mail.json','utf8')).subject.match(/\d{6}/)[0];
 await p.fill('#fCode','123456');await p.fill('#fPw','newpass1');await p.click('#fGo');await p.waitForTimeout(800);
 console.log('wrong code:',await p.textContent('#fMsg'));
 await p.fill('#fCode',code);await p.click('#fGo');await p.waitForTimeout(1500);
 console.log('after reset hash:',await p.evaluate(()=>location.hash),'tok:',!!(await p.evaluate(()=>localStorage.getItem('yp_tok'))));
 // 项目库：搜索 → 选择 → 生成
 await p.goto(B+'/app#/new/ap');await p.waitForTimeout(1200);
 await p.fill('#pFind','港大 金融');await p.waitForTimeout(300);
 console.log('hits 港大 金融:',await p.$$eval('#pHits .hit',x=>x.map(y=>y.innerText.replace(/\n/g,' '))));
 await p.fill('#pFind','nus cs');await p.waitForTimeout(300);
 console.log('hits nus cs:',await p.$$eval('#pHits .hit',x=>x.map(y=>y.innerText.replace(/\n/g,' '))));
 await p.fill('#pFind','帝国理工');await p.waitForTimeout(300);
 console.log('hits 帝国理工:',await p.$$eval('#pHits .hit',x=>x.length));
 await p.click('#pHits .hit');await p.waitForTimeout(300);
 console.log('picked:',await p.inputValue('#pSchool'),'|',await p.inputValue('#pProg'),'| field',await p.inputValue('#pField'),'| desc',(await p.inputValue('#pDesc')).length);
 await p.screenshot({path:OUT+'/f2-prog-picked.png',fullPage:true});
 await p.$eval('#pCvBox details',d=>d.open=true);await p.fill('#pCv','BSc Finance, Fudan. Intern at CICC equity research: wrote 2 consumer sector reports.');
 await p.click('#pGo');await p.waitForTimeout(4000);
 console.log('after gen hash:',await p.evaluate(()=>location.hash));
 await p.screenshot({path:OUT+'/f3-prog-aha.png',fullPage:true});
 // 题库方向页里的项目入口 + 深链
 await p.goto(B+'/app#/field/ap-mkt');await p.waitForTimeout(1200);
 console.log('field progs:',await p.$$eval('details.law .hit',x=>x.length));
 await p.goto(B+'/app#/new/ap/cuhk-mscmkt');await p.waitForTimeout(1200);
 console.log('deeplink picked:',await p.inputValue('#pProg'),await p.inputValue('#pSchool'));
 // 公开题库页
 await p.goto(B+'/bank/ap-fin');await p.waitForTimeout(500);
 await p.locator('.progs').first().scrollIntoViewIfNeeded();await p.screenshot({path:OUT+'/f4-bank-progs.png'});
 console.log('ERRS',errs);await b.close();
})();
