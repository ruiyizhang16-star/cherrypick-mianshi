// 检查所有网站都不向用户显示「仅剩 X 席」
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--host-resolver-rules=MAP mianshi.cherrypick.cc 127.0.0.1:8787, MAP kouyu.cherrypick.cc 127.0.0.1:8787']});let fail=0;
for(const u of ['http://kouyu.cherrypick.cc/','http://mianshi.cherrypick.cc/classic','http://mianshi.cherrypick.cc/qiuzhi','http://mianshi.cherrypick.cc/','http://mianshi.cherrypick.cc/app']){
 const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(u);await p.waitForTimeout(2500);
 const txt=await p.evaluate(()=>document.body.innerText);
 const m=txt.match(/.{0,20}(仅剩|剩余.{0,4}席|本期已满|名额|Sold out).{0,20}/);
 const bad=!!m||errs.length;if(bad)fail++;
 console.log(bad?'FAIL':'OK  ',u,m?m[0]:'',errs.join('|'));await p.close();}
await b.close();console.log(fail?fail+' FAIL':'0 FAIL');process.exit(fail?1:0)})();
