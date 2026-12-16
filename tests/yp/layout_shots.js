// 首页、留学面、求职面页面排版截图（看有没有大块空白）
const {chromium}=require('playwright');const out=process.argv[2]||'/tmp/hs';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--host-resolver-rules=MAP mianshi.cherrypick.cc 127.0.0.1:8787, MAP kouyu.cherrypick.cc 127.0.0.1:8787']});const U='http://mianshi.cherrypick.cc';
for(const [n,u,w] of [['home',U+'/',1280],['home-m',U+'/',390],['lx',U+'/liuxue',1280],['qz',U+'/qiuzhi',1280]]){const p=await b.newPage({viewport:{width:w,height:900}});await p.goto(u);await p.waitForTimeout(1200);await p.screenshot({path:out+'/'+n+'.png',fullPage:true});await p.close();}
const d=await b.newPage({viewport:{width:1280,height:900}});await d.goto(U+'/app#/signup');await d.fill('#aEm','l'+Date.now()+'@test.com');await d.fill('#aPw','123456');await d.click('#aGo');await d.waitForTimeout(1500);
await d.goto(U+'/app#/home/job');await d.reload();await d.waitForTimeout(1500);await d.screenshot({path:out+'/appjob.png',fullPage:true});
await d.click('.catnav a[href="#c-data"]');await d.waitForTimeout(800);console.log('hash',await d.evaluate(()=>location.hash));
await b.close()})();
