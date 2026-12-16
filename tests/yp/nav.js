// 樱答：留学面新结构 地区 → 学校 → 学科 → 项目 → 题库；搜索栏；多项目保存
// 用法：start.sh 起好服务后  node nav.js /tmp/shots
const {chromium}=(()=>{try{return require('playwright')}catch(e){return require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright')}})();
const fs=require('fs');const OUT=process.argv[2]||'/tmp/shots';fs.mkdirSync(OUT,{recursive:true});
const B='http://mianshi.cherrypick.cc';
let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad++};
const T=p=>p.waitForTimeout(400);
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--host-resolver-rules=MAP mianshi.cherrypick.cc 127.0.0.1:8787']});
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});const p=await ctx.newPage();
 const errs=[];p.on('pageerror',e=>errs.push('pageerror '+e.message));
 await p.goto(B+'/app#/signup');await p.fill('#aEm','nv'+Date.now()+'@test.cc');await p.fill('#aPw','pass1234');await p.click('#aGo');await p.waitForTimeout(1500);
 await p.evaluate(()=>{localStorage.setItem('yp_line','ap');localStorage.setItem('yp_reg','us')});
 await p.goto(B+'/app#/home/ap');await p.waitForTimeout(1500);
 ok(await p.$('#apFind'),'首页有搜索栏');
 ok(!(await p.$('#liveGo')),'去掉了「随机抽一题」');
 ok(!(await p.$('a[href^="#/field/"]')),'首页不再有「按专业练」');
 await p.screenshot({path:OUT+'/n1-home.png',fullPage:true});
 // 搜索
 const q=async s=>{await p.fill('#apFind',s);await T(p);return p.$$eval('#apHits .prow',x=>x.map(y=>y.getAttribute('href').slice(4)))};
 let r=await q('哥大金融工程');ok(r[0]==='cu-msfe','「哥大金融工程」第一个是哥大 MSFE：'+r.slice(0,3));
 r=await q('UCL Business Analytics');ok(r[0]==='ucl-msba','英文名搜 UCL BA：'+r.slice(0,3));
 r=await q('港大 MFin');ok(r.includes('hku-mfin'),'港大 MFin：'+r.slice(0,3));
 r=await q('多大');ok(r.length>=3&&r.every(x=>x.startsWith('uoft')),'只搜学校「多大」：'+r);
 r=await q('Wharton MSF 金融');const t=await p.textContent('#apHits');ok(/没找到/.test(t)&&r.length>0,'搜不到时给相似项目：'+r.slice(0,4));
 await p.screenshot({path:OUT+'/n2-search-sim.png',fullPage:false});
 await p.fill('#apFind','');
 // 地区 → 学校
 await p.click('.regtab[data-reg="ca"]');await T(p);
 const sch=await p.$$eval('.schc b',x=>x.map(y=>y.textContent));ok(sch.length===3,'加拿大 3 所：'+sch);
 await p.click('.schc:has-text("麦吉尔")');await p.waitForTimeout(800);
 ok(/#\/s\/McGill/.test(p.url()),'进入学校页');
 await p.goto(B+'/app#/s/Columbia');await p.waitForTimeout(1200);
 const cats=await p.$$eval('.catnav a',x=>x.map(y=>y.textContent.trim()));ok(cats.length>=2,'哥大学科分类：'+cats.join(' | '));
 await p.screenshot({path:OUT+'/n3-school.png',fullPage:true});
 await p.click('.prow[href="#/p/cu-msfe"]');await p.waitForTimeout(800);
 const nq=await p.$$eval('.qi',x=>x.length),nreq=await p.$$eval('.req li',x=>x.length);
 ok(nq>=8&&nreq>=2,'项目页：题 '+nq+' 道，申请要求 '+nreq+' 条');
 await p.screenshot({path:OUT+'/n4-prog.png',fullPage:true});
 // 生成定制题 → 存进我的项目 → 项目页变成「继续练」
 await p.click('a[href="#/new/ap/cu-msfe"]');await p.waitForTimeout(1500);
 ok((await p.inputValue('#pProg')).includes('Financial Engineering'),'定制题页已带入项目');
 await p.$eval('#pCvBox details',d=>d.open=true);await p.fill('#pCv','BSc Math, Fudan. Quant intern at a hedge fund: built a momentum backtest in Python.');
 await p.click('#pGo');await p.waitForTimeout(4000);
 await p.goto(B+'/app#/p/cu-msfe');await p.waitForTimeout(1200);
 ok(/继续练我的/.test(await p.textContent('.pcta')),'生成后项目页显示「继续练我的定制题」');
 await p.goto(B+'/app#/home/ap');await p.waitForTimeout(1200);
 const mine=await p.$$eval('.mineh',x=>x.map(y=>y.textContent));ok(mine.length>=1,'我的申请项目分组：'+mine);
 const lim=await p.textContent('.sec-h span');console.log('  ',lim);
 // 电脑版
 await p.setViewportSize({width:1440,height:900});await p.goto(B+'/app#/s/HKU');await p.waitForTimeout(1200);
 const w=await p.$eval('#view',e=>e.getBoundingClientRect().width);ok(w>1000,'电脑版内容宽 '+Math.round(w)+'px');
 await p.screenshot({path:OUT+'/n5-desk-school.png'});
 await p.goto(B+'/app#/p/hku-mfin');await p.waitForTimeout(1000);await p.screenshot({path:OUT+'/n6-desk-prog.png'});
 await p.goto(B+'/app#/home/ap');await p.waitForTimeout(1000);await p.screenshot({path:OUT+'/n7-desk-home.png',fullPage:true});
 console.log('ERRS',errs);ok(!errs.length,'无页面报错');
 await b.close();process.exit(bad?1:0);
})();
