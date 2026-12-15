// 已登录求职码的人能看到并进入留学面；两条线的码各自记住
const {chromium}=(()=>{try{return require('playwright')}catch(e){return require('/opt/node22/lib/node_modules/playwright')}})();
const [IV,AP,OUT]=[process.argv[2],process.argv[3],process.argv[4]||'/tmp/shots'];
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--host-resolver-rules=MAP mianshi.cherrypick.cc 127.0.0.1:8787']});
 const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 const st=async tag=>{await p.waitForTimeout(900);const s=await p.evaluate(()=>({path:location.pathname,view:EV('current'),site:EV('SITE'),title:document.title,sw:document.querySelector('#swHome').innerText,swHref:document.querySelector('#swHome').getAttribute('href'),lmsg:document.querySelector('#lmsg').innerText}));console.log(tag,JSON.stringify(s))};
 await p.goto('http://mianshi.cherrypick.cc/qiuzhi');await p.evaluate(c=>EV(`login('${c}')`),IV);await st('1-iv-login');
 await p.screenshot({path:OUT+'/track-home.png'});
 await p.goto('http://mianshi.cherrypick.cc/liuxue');await st('2-visit-liuxue');
 await p.evaluate(c=>EV(`login('${c}')`),AP);await st('3-ap-login');
 await p.goto('http://mianshi.cherrypick.cc/qiuzhi');await st('4-back-qiuzhi');
 await p.goto('http://mianshi.cherrypick.cc/liuxue');await st('5-back-liuxue');
 console.log('errors',JSON.stringify(errs));await b.close();
})();
