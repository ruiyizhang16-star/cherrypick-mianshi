// 樱答求职面：岗位搜索栏、我定制的岗位、更多方向、大厂按职位细分
const {chromium}=(()=>{try{return require('playwright')}catch(e){return require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright')}})();
const fs=require('fs');const OUT=process.argv[2]||'/tmp/shots';fs.mkdirSync(OUT,{recursive:true});
const B='http://mianshi.cherrypick.cc';
let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad++};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--host-resolver-rules=MAP mianshi.cherrypick.cc 127.0.0.1:8787']});
 for(const [vw,tag] of [[390,'m'],[1280,'d']]){
  const ctx=await b.newContext({viewport:{width:vw,height:vw<500?844:900},deviceScaleFactor:vw<500?2:1});const p=await ctx.newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(B+'/app#/signup');await p.fill('#aEm','jb'+tag+Date.now()+'@test.cc');await p.fill('#aPw','pass1234');await p.click('#aGo');await p.waitForTimeout(1500);
  await p.evaluate(()=>{localStorage.setItem('yp_line','job')});
  await p.goto(B+'/app#/home/job');await p.waitForTimeout(1500);
  ok(await p.$('#jobFind'),tag+' 有岗位搜索栏');
  const cats=await p.$$eval('.catblock h3',x=>x.map(y=>y.textContent));ok(['生物、化学与科研','艺术、设计与传媒','教育、法律与公共','数据与 AI'].every(c=>cats.includes(c)),tag+' 新分类：'+cats.join('、'));
  if(tag==='m')await p.screenshot({path:`${OUT}/j1-home-${tag}.png`});
  const q=async s=>{await p.fill('#jobFind',s);await p.waitForTimeout(300);return p.$$eval('#jobHits .prow',x=>x.map(y=>y.getAttribute('href')))};
  let r=await q('CRA');ok(r.includes('#/field/job-clin'),tag+' 搜 CRA → 临床研究：'+r.slice(0,3));
  r=await q('Google 产品');ok(r[0]==='#/field/co-google/pm',tag+' 搜 Google 产品 → Google APM：'+r.slice(0,3));
  r=await q('平面设计');ok(r.includes('#/field/job-graphic'),tag+' 搜 平面设计：'+r.slice(0,3));
  r=await q('量化');ok(r.includes('#/field/job-quant'),tag+' 搜 量化：'+r.slice(0,3));
  r=await q('化学');ok(r.includes('#/field/job-chem'),tag+' 搜 化学：'+r.slice(0,3));
  await q('字节 运营');if(tag==='m')await p.screenshot({path:`${OUT}/j2-search-${tag}.png`});
  r=await q('潜水艇驾驶员');ok(r.length===0&&/贴 JD/.test(await p.textContent('#jobHits')),tag+' 搜不到时引导贴 JD');
  await p.fill('#jobFind','');
  // 大厂按职位
  await p.goto(B+'/app#/field/co-amazon');await p.waitForTimeout(1200);
  const tabs=await p.$$eval('.rtabs .chip',x=>x.map(y=>y.textContent));ok(tabs.length===4,tag+' Amazon 职位：'+tabs.join(' | '));
  await p.click('.rtabs .chip:has-text("Operations")');await p.waitForTimeout(800);
  const qty=await p.$$eval('.qty',x=>x.map(y=>y.textContent));ok(qty.length===2&&/Operations/.test(qty[0]),tag+' 只看运营职位题：'+qty.join(' | '));
  await p.screenshot({path:`${OUT}/j3-co-role-${tag}.png`,fullPage:tag==='d'});
  // 定制一个岗位 → 出现在「我定制的岗位」
  await p.goto(B+'/app#/new/job');await p.waitForTimeout(1200);await p.fill('#jCo','Acme');await p.fill('#jRole','Data Analyst Intern');
  await p.fill('#jJd','We are looking for a data analyst intern who can write SQL, build dashboards and communicate insights to stakeholders. '.repeat(2));
  await p.click('#jGo');await p.waitForTimeout(3000);
  await p.goto(B+'/app#/home/job');await p.waitForTimeout(1500);
  ok((await p.textContent('.mine')).includes('Acme'),tag+' 我定制的岗位按公司分组显示');
  await p.fill('#jobFind','acme');await p.waitForTimeout(300);ok((await p.textContent('#jobHits')).includes('Data Analyst Intern'),tag+' 搜索也能搜到我定制的岗位');
  ok(errs.length===0,tag+' 无页面报错 '+errs.join(' | '));
  await ctx.close();
 }
 await b.close();console.log(bad?`${bad} FAIL`:'ALL PASS');process.exit(bad?1:0);
})();
