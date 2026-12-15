// Presentation 陪练全流程（口语站）。用法: node pres_test.js <TRY-码> <截图目录>
const {chromium}=(()=>{try{return require('playwright')}catch(e){return require('/opt/node22/lib/node_modules/playwright')}})();
const fs=require('fs');const CODE=process.argv[2],OUT=process.argv[3]||'/tmp/pres';fs.mkdirSync(OUT,{recursive:true});
const setMode=m=>fs.writeFileSync('/tmp/mock_mode.json',JSON.stringify(m));
const SCRIPT=`--- Slide 1
Gen Z coffee habits on campus. Why it matters.
--- Slide 2
Survey of 200 students in one week. 60% buy coffee daily. Price matters more than brand.
--- Slide 3
Recommendation: student discounts and a simple mobile app.`;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--host-resolver-rules=MAP kouyu.cherrypick.cc 127.0.0.1:8787','--unsafely-treat-insecure-origin-as-secure=http://kouyu.cherrypick.cc','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,permissions:['microphone']});
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 const shot=async n=>{await p.waitForTimeout(400);await p.screenshot({path:`${OUT}/${n}.png`,fullPage:true})};
 const txt=async sel=>(await p.locator(sel).first().innerText().catch(()=>'')).slice(0,300);
 setMode({});
 await p.goto('http://kouyu.cherrypick.cc/');await p.evaluate(()=>{localStorage.setItem('nosr',String(Date.now()));localStorage.setItem('guided','1');localStorage.setItem('a2hs','1')});await p.reload();
 await shot('0-login');
 await p.fill('#code',CODE);await p.click('#go');await p.waitForSelector('#presCard:visible');await shot('1-home');
 await p.click('#presCard');await shot('2-pres-list');
 await p.click('[data-ps=new]');
 setMode({prep:'bad'});await p.fill('#psText',SCRIPT);await p.click('#psGo');await p.waitForTimeout(1500);console.log('PREP-BAD:',await txt('#psMsg'));
 setMode({});await p.click('#psGo');await p.waitForSelector('[data-run=page]');await shot('3-deck');
 await p.click('[data-run=page]');await p.waitForSelector('#psClock');await shot('4-page');
 // 录音 → 空转写
 setMode({stt:'[silence]'});await p.click('#psTalk');await p.waitForTimeout(2500);await p.click('#psTalk');await p.waitForTimeout(2500);
 console.log('EMPTY-STT:',await txt('#psSt'),'| still page:',await p.locator('#psClock').count());await shot('5-empty-stt');
 // 录音 → 有转写 → 评分接口返回不完整
 setMode({stt:'Good morning everyone today I will talk about how Gen Z students buy coffee on campus',pres:'bad'});
 await p.click('#psTalk');await p.waitForTimeout(3000);await p.click('#psTalk');await p.waitForTimeout(3000);
 console.log('SCORE-BAD:',await txt('#psSt'),'| kept:',await p.inputValue('#psInp'));await shot('6-score-incomplete');
 // 同一页打字重交 → 完整反馈
 setMode({});await p.click('#psSend');await p.waitForSelector('.ps-fb');console.log('FEEDBACK:',(await txt('.ps-fb')).replace(/\n/g,' | '));await shot('7-feedback');
 await p.click('#psNext');await p.waitForSelector('#psClock');
 // 太短
 await p.fill('#psInp','yes ok');await p.click('#psSend');await p.waitForTimeout(500);console.log('TOO-SHORT:',await txt('#psSt'));
 // Q&A
 await p.click('[data-ps=deck]');await p.click('[data-run=qa]');await p.waitForSelector('.ps-q');await shot('8-qa');
 await p.fill('#psInp','We chose a survey because it was faster and reached more students in one week');await p.click('#psSend');await p.waitForSelector('.ps-fb');await shot('9-qa-feedback');
 // 5 分钟速练
 await p.click('[data-ps=deck]');await p.click('[data-run=drill]');await p.waitForSelector('#psClock');await shot('10-drill');
 await p.fill('#psInp','Raise your hand if you bought coffee today most of you right');await p.click('#psSend');await p.waitForSelector('.ps-fb');await p.click('#psNext');
 await p.fill('#psInp','To sum up price and convenience win for Gen Z happy to take questions');await p.click('#psSend');await p.waitForSelector('.ps-fb');await p.click('#psNext');await shot('11-drill-done');
 console.log('DONE-PAGE:',(await txt('#v-pres')).replace(/\n/g,' | ').slice(0,200));
 console.log('errors:',errs);await b.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
