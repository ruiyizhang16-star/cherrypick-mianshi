// 樱答：留学面「按地区筛项目」回归测试（选加拿大只出现加拿大学校）
// 用法：start.sh 起好服务后  node region.js /tmp/shots
const {chromium}=(()=>{try{return require('playwright')}catch(e){return require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright')}})();
const fs=require('fs');const OUT=process.argv[2]||'/tmp/shots';fs.mkdirSync(OUT,{recursive:true});
const B='http://mianshi.cherrypick.cc';
const CA=['UofT','UBC','McGill'],UK=['Oxford','Cambridge','Imperial','UCL','LSE'];
let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad++};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--host-resolver-rules=MAP mianshi.cherrypick.cc 127.0.0.1:8787']});
 const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2})).newPage();
 await p.goto(B+'/progs.json');const j=JSON.parse(await p.textContent('body'));
 ok(j.progs.length>=80&&j.progs.every(P=>P.reg&&P.sz&&Array.isArray(P.req)),'progs.json 有 '+j.progs.length+' 个项目，字段齐全');
 const errs=[];p.on('pageerror',e=>errs.push('pageerror '+e.message));
 await p.goto(B+'/app#/signup');await p.fill('#aEm','rg'+Date.now()+'@test.cc');await p.fill('#aPw','pass1234');await p.click('#aGo');await p.waitForTimeout(1500);
 await p.evaluate(()=>localStorage.setItem('yp_reg','ca'));
 // 方向页：加拿大 + 金融 → 只出现加拿大学校
 await p.goto(B+'/app#/field/ap-fin');await p.waitForTimeout(1500);
 const fin=await p.$$eval('#fProgs .hit',x=>x.map(y=>y.getAttribute('href')));
 console.log('  加拿大·金融：',fin);
 ok(fin.length>0&&fin.every(h=>/mcgill|uoft|ubc/.test(h)),'方向页只列加拿大项目');
 await p.screenshot({path:OUT+'/r1-field-ca-fin.png',fullPage:true});
 // 添加项目页：学校条只列加拿大
 await p.goto(B+'/app#/new/ap');await p.waitForTimeout(1500);
 const chips=await p.$$eval('#pSchools [data-sz]',x=>x.map(y=>y.textContent));
 console.log('  加拿大学校条：',chips);
 ok(chips.length===3&&!chips.includes('帝国理工')&&!chips.includes('新国立'),'学校条只有加拿大 3 所');
 await p.fill('#pFind','金融');await p.waitForTimeout(300);
 const h1=await p.$$eval('#pHits .hit',x=>x.map(y=>y.dataset.p));
 ok(h1.length>0&&h1.every(id=>/^(mcgill|uoft|ubc)/.test(id)),'加拿大下搜「金融」只出加拿大：'+h1.join(','));
 await p.fill('#pFind','帝国理工');await p.waitForTimeout(300);
 const t2=await p.textContent('#pHits');
 ok(/加拿大没找到/.test(t2)&&/英国/.test(t2),'加拿大下搜帝国理工 → 提示加拿大没找到，并标注「英国」');
 await p.screenshot({path:OUT+'/r2-new-ca-imperial.png',fullPage:true});
 // 切到英国
 await p.click('#pReg [data-reg="uk"]');await p.waitForTimeout(300);
 const chips2=await p.$$eval('#pSchools [data-sz]',x=>x.map(y=>y.textContent));
 ok(chips2.length===5&&chips2.includes('帝国理工'),'切到英国后学校条：'+chips2.join(' '));
 const h3=await p.$$eval('#pHits .hit',x=>x.map(y=>y.dataset.p));
 ok(h3.length>0&&h3.every(id=>/^(ic|imperial)-/.test(id)),'切到英国后同一搜索直接出帝国理工');
 // 选一个美国项目：申请要求列表 + 介绍带入
 await p.click('#pReg [data-reg="us"]');await p.waitForTimeout(200);
 await p.fill('#pFind','哥大 金融工程');await p.waitForTimeout(300);
 await p.click('#pHits .hit');await p.waitForTimeout(300);
 const req=await p.$$eval('#pPick .req li',x=>x.length),desc=await p.inputValue('#pDesc');
 ok(req>=2&&/Admission requirements/.test(desc)&&/Interview/.test(desc),'选哥大 MSFE：要求 '+req+' 条，已带入介绍');
 await p.screenshot({path:OUT+'/r3-pick-us.png',fullPage:true});
 console.log('ERRS',errs);ok(!errs.length,'无页面报错');
 await b.close();process.exit(bad?1:0);
})();
