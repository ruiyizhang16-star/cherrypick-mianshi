// 樱答：项目页 Kira / 真人面两套题、页面明显不同；Kira 题按 Kira 计时；专业 Kira 模拟
const {chromium}=(()=>{try{return require('playwright')}catch(e){return require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright')}})();
const fs=require('fs');const OUT=process.argv[2]||'/tmp/shots';fs.mkdirSync(OUT,{recursive:true});
const B='http://mianshi.cherrypick.cc';
let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad++};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--host-resolver-rules=MAP mianshi.cherrypick.cc 127.0.0.1:8787']});
 for(const [vw,tag] of [[390,'m'],[1280,'d']]){
  const ctx=await b.newContext({viewport:{width:vw,height:vw<500?844:900},deviceScaleFactor:vw<500?2:1});const p=await ctx.newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(B+'/app#/signup');await p.fill('#aEm','km'+tag+Date.now()+'@test.cc');await p.fill('#aPw','pass1234');await p.click('#aGo');await p.waitForTimeout(1500);
  await p.evaluate(()=>{localStorage.setItem('yp_line','ap');localStorage.setItem('yp_reg','hk');localStorage.setItem('yp_mode','kira')});
  await p.goto(B+'/app#/p/hku-mfin');await p.waitForTimeout(1500);
  const kq=await p.$$eval('.qi .en',x=>x.map(y=>y.textContent));ok(await p.$('.mp-kira'),tag+' Kira 面板');
  ok(kq.some(t=>/investment banking or asset management/.test(t)),tag+' 显示金融 Kira 题');
  await p.$eval('.mtog',e=>e.scrollIntoView({block:'start'}));await p.screenshot({path:`${OUT}/k1-kira-${tag}.png`});
  await p.click('.mtog [data-mode=live]');await p.waitForTimeout(500);
  const lq=await p.$$eval('.qi .en',x=>x.map(y=>y.textContent));ok(await p.$('.mp-live')&&!(await p.$('.mp-kira')),tag+' 切到真人面面板');
  const same=lq.filter(t=>kq.includes(t)).length;ok(same===0,tag+` 两套题不重复（重复 ${same}）`);
  await p.$eval('.mtog',e=>e.scrollIntoView({block:'start'}));await p.screenshot({path:`${OUT}/k2-live-${tag}.png`});
  // 回 Kira，点一道 Kira 题：计时按港 Kira
  await p.click('.mtog [data-mode=kira]');await p.waitForTimeout(400);
  await p.click('.qi');await p.waitForTimeout(1200);const room=await p.textContent('body');ok(/Kira|只录一次|准备/.test(room),tag+' Kira 题进入考场');
  if(tag==='d')await p.screenshot({path:`${OUT}/k3-room-${tag}.png`});
  await p.reload();await p.waitForTimeout(1500);
  await p.click('#kMock');await p.waitForTimeout(1200);ok(/1\s*\/\s*5|第 1 题|5 题/.test(await p.textContent('body')),tag+' 金融 Kira 全真模拟开始');
  ok(errs.length===0,tag+' 无页面报错 '+errs.join(' | '));
  await ctx.close();
 }
 await b.close();console.log(bad?`${bad} FAIL`:'ALL PASS');process.exit(bad?1:0);
})();
