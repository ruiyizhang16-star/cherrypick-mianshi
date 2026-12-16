// 樱答：简历上传卡片 + 面试小抄（留学面 / 求职面）
// 用法：start.sh 起好服务后  node sheet.js /tmp/shots
const {chromium}=(()=>{try{return require('playwright')}catch(e){return require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright')}})();
const fs=require('fs');const OUT=process.argv[2]||'/tmp/shots';fs.mkdirSync(OUT,{recursive:true});
const B='http://mianshi.cherrypick.cc';
let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad++};
// 最小的 PDF，当作简历上传
const PDF=Buffer.from('%PDF-1.1\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 300]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n'+'x'.repeat(200));
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--host-resolver-rules=MAP mianshi.cherrypick.cc 127.0.0.1:8787']});
 for(const [vw,tag] of [[390,'m'],[1280,'d']]){
  const ctx=await b.newContext({viewport:{width:vw,height:vw<500?844:900},deviceScaleFactor:vw<500?2:1});const p=await ctx.newPage();
  const errs=[];p.on('pageerror',e=>errs.push('pageerror '+e.message));
  await p.goto(B+'/app#/signup');await p.fill('#aEm','sh'+tag+Date.now()+'@test.cc');await p.fill('#aPw','pass1234');await p.click('#aGo');await p.waitForTimeout(1500);
  await p.evaluate(()=>{localStorage.setItem('yp_line','ap');localStorage.setItem('yp_reg','hk')});
  await p.goto(B+'/app#/new/ap/hku-mfin');await p.waitForTimeout(1500);
  const box=await p.$('#pCvBox');ok(box,tag+' 简历卡片显示');
  const yPick=await p.$eval('#pPick',e=>e.getBoundingClientRect().bottom),yCv=await p.$eval('#pCvBox',e=>e.getBoundingClientRect().top),yField=await p.$eval('#pField',e=>e.getBoundingClientRect().top);
  ok(yCv>yPick&&yCv<yField,tag+' 简历卡片紧跟在选中的项目下面');
  await p.$eval('#pCvBox',e=>e.scrollIntoView({block:'center'}));await p.screenshot({path:`${OUT}/s1-cv-${tag}.png`});
  await p.setInputFiles('#pFile',{name:'我的简历.pdf',mimeType:'application/pdf',buffer:PDF});await p.waitForTimeout(400);
  ok(await p.isVisible('#pOn')&&!(await p.isVisible('#pDrop')),tag+' 选中文件后显示文件名');
  ok((await p.textContent('#pFileN')).includes('我的简历.pdf'),tag+' 文件名正确');
  await p.screenshot({path:`${OUT}/s2-cv-picked-${tag}.png`});
  await p.click('#pRm');ok(await p.isVisible('#pDrop'),tag+' 「换一个」恢复上传区');
  await p.setInputFiles('#pFile',{name:'cv.docx',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',buffer:Buffer.from('x')});await p.waitForTimeout(300);
  ok(/只支持 PDF/.test(await p.textContent('#pMsg')),tag+' Word 文件给出提示');
  await p.setInputFiles('#pFile',{name:'我的简历.pdf',mimeType:'application/pdf',buffer:PDF});await p.waitForTimeout(400);
  await p.click('#pGo');await p.waitForTimeout(3000);
  await p.click('a.btn-cherry');await p.waitForTimeout(1200);
  ok(await p.$('.cscard'),tag+' 项目页有面试小抄卡片');
  await p.$eval('.cscard',e=>e.scrollIntoView({block:'center'}));await p.screenshot({path:`${OUT}/s3-card-${tag}.png`});
  await p.click('.cscard a');await p.waitForTimeout(2500);
  ok(await p.$('#cs'),tag+' 小抄生成出来了');
  const st=await p.$$eval('.csstory',x=>x.length),qa=await p.$$eval('.csqs li',x=>x.length),ask=await p.$$eval('.cs section ol li span[lang=en]',x=>x.length);
  ok(st===3&&qa>=5&&ask>=3,`${tag} 故事 ${st} 个、题 ${qa} 道、反问 ${ask} 个`);
  await p.screenshot({path:`${OUT}/s4-sheet-${tag}.png`,fullPage:true});
  // 再打开：直接读保存的，不再调 AI
  const n0=fs.readFileSync('/tmp/mock_log.txt','utf8').split('\n').length;
  await p.reload();await p.waitForTimeout(1500);ok(await p.$('#cs'),tag+' 再打开直接显示');
  ok(fs.readFileSync('/tmp/mock_log.txt','utf8').split('\n').length===n0,tag+' 再打开不重新调 AI');
  if(tag==='d'){await p.emulateMedia({media:'print'});await p.pdf?.call;await p.screenshot({path:`${OUT}/s5-print-${tag}.png`,fullPage:true});
   ok(!(await p.isVisible('.cstools')),'打印时隐藏按钮');await p.emulateMedia({media:'screen'})}
  // 求职面：JD 表单也有简历卡片
  await p.evaluate(()=>localStorage.setItem('yp_line','job'));await p.goto(B+'/app#/new/job');await p.waitForTimeout(1500);
  ok(await p.$('#jCvBox'),tag+' JD 表单有简历卡片');
  await p.fill('#jRole','Data Analyst Intern');await p.fill('#jJd','We are looking for a data analyst intern who can write SQL, build dashboards and communicate insights to stakeholders. '.repeat(2));
  await p.setInputFiles('#jFile',{name:'cv.pdf',mimeType:'application/pdf',buffer:PDF});await p.waitForTimeout(400);
  if(tag==='m')await p.screenshot({path:`${OUT}/s6-jd-${tag}.png`,fullPage:true});
  await p.click('#jGo');await p.waitForTimeout(3000);
  await p.click('a.btn-cherry');await p.waitForTimeout(1200);
  await p.click('.cscard a');await p.waitForTimeout(2500);ok(await p.$('#cs'),tag+' 求职面小抄生成');
  ok(errs.length===0,tag+' 无页面报错 '+errs.join(' | '));
  await ctx.close();
 }
 await b.close();console.log(bad?`${bad} FAIL`:'ALL PASS');process.exit(bad?1:0);
})();
