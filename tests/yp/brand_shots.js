// 新标志在各页面的截图（手机 + 电脑）
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const OUT=process.argv[2]||'/tmp/gs';
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--host-resolver-rules=MAP mianshi.cherrypick.cc 127.0.0.1:8787, MAP kouyu.cherrypick.cc 127.0.0.1:8787']});
 const errs=[];const m=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true})).newPage();m.on('pageerror',e=>errs.push(e.message));
 await m.goto('http://mianshi.cherrypick.cc/');await m.waitForTimeout(800);await m.screenshot({path:OUT+'/b-home.png'});
 await m.goto('http://kouyu.cherrypick.cc/');await m.waitForTimeout(800);await m.screenshot({path:OUT+'/b-kouyu.png',clip:{x:0,y:0,width:390,height:300}});
 const d=await (await b.newContext({viewport:{width:1280,height:800},deviceScaleFactor:1})).newPage();await d.goto('http://mianshi.cherrypick.cc/pricing');await d.waitForTimeout(800);await d.screenshot({path:OUT+'/b-desktop.png',clip:{x:0,y:0,width:1280,height:360}});
 const imgs=await m.evaluate(()=>[...document.images].map(i=>i.naturalWidth));console.log('kouyu imgs',imgs,'errors',JSON.stringify(errs));await b.close()})();
