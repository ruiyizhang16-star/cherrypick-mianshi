// 截图：入口页（不需要登录）。用法: node shots.js <输出目录> <路径...>
const {chromium}=(()=>{try{return require('playwright')}catch(e){return require('/opt/node22/lib/node_modules/playwright')}})();
const OUT=process.argv[2],paths=process.argv.slice(3);
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--host-resolver-rules=MAP mianshi.cherrypick.cc 127.0.0.1:8787, MAP kouyu.cherrypick.cc 127.0.0.1:8787']});
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 require('fs').mkdirSync(OUT,{recursive:true});
 for(const u of paths){await p.goto(u);await p.waitForTimeout(700);const n=u.replace(/^https?:\/\//,'').replace(/[^a-z0-9]+/gi,'_');await p.screenshot({path:`${OUT}/${n}.png`,fullPage:true});console.log(n,await p.title())}
 console.log('errors:',errs);await b.close()})();
