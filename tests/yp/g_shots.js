// Google 登录页面截图 + 浏览器里走一遍（拦截 accounts.google.com，直接回调）
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const OUT=process.argv[2]||'/tmp/gs';require('fs').mkdirSync(OUT,{recursive:true});
require('fs').writeFileSync('/tmp/mock_mode.json',JSON.stringify({g:{sub:'shot'+Date.now(),email:'shot'+Date.now()+'@gmail.com'}}));
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--host-resolver-rules=MAP mianshi.cherrypick.cc 127.0.0.1:8787, MAP kouyu.cherrypick.cc 127.0.0.1:8787']});
 const errs=[];const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
 await c.route(/\/auth\/google(\?|$)/,async r=>{const ru=new URL(r.request().url());const res=await r.fetch({url:'http://127.0.0.1:8787'+ru.pathname+ru.search,headers:{host:'mianshi.cherrypick.cc'},maxRedirects:0});const h=res.headers();const u=new URL(h.location);r.fulfill({status:302,headers:{location:'http://mianshi.cherrypick.cc/auth/google/cb?state='+u.searchParams.get('state')+'&code=goodcode','set-cookie':h['set-cookie']}})});
 await p.goto('http://mianshi.cherrypick.cc/app#/signup');await p.waitForTimeout(700);await p.screenshot({path:OUT+'/g1-signup.png',fullPage:true});
 await p.click('#gGo');await p.waitForFunction(()=>/#\/home/.test(location.hash),null,{timeout:15000}).catch(async()=>console.log('stuck at',p.url(),await p.textContent('#view').catch(()=>'')));await p.waitForTimeout(1200);
 console.log('after google:',p.url(),await p.evaluate(()=>!!localStorage.getItem('yp_tok')));
 await p.screenshot({path:OUT+'/g2-home.png'});
 await p.goto('http://mianshi.cherrypick.cc/app#/me');await p.waitForTimeout(1200);
 console.log('set pw section:',await p.evaluate(()=>[...document.querySelectorAll('.sec-h h2')].map(x=>x.textContent).join('|')),'old field:',await p.evaluate(()=>!!document.querySelector('#pwO')));
 const w=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.47'})).newPage();
 await w.goto('http://mianshi.cherrypick.cc/app#/login');await w.waitForTimeout(700);console.log('wechat has button:',await w.evaluate(()=>!!document.querySelector('#gGo')));await w.screenshot({path:OUT+'/g3-wechat-login.png'});
 const e=await c.newPage();await e.goto('http://mianshi.cherrypick.cc/app?gerr=state#/login');await e.waitForTimeout(700);console.log('gerr msg:',await e.textContent('#aMsg'),e.url());
 const k=await c.newPage();await k.goto('http://kouyu.cherrypick.cc/');await k.waitForTimeout(800);console.log('kouyu title:',await k.title(),'| h1:',await k.textContent('header h1'));await k.screenshot({path:OUT+'/g4-kouyu.png'});
 console.log('errors',JSON.stringify(errs));require('fs').writeFileSync('/tmp/mock_mode.json','{}');await b.close()})();
