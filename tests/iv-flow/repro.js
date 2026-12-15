// 复现：空转写 / score:0 缺 fix / 同题文字提交
const {chromium}=(()=>{try{return require('playwright')}catch(e){return require('/opt/node22/lib/node_modules/playwright')}})();
const fs=require('fs');
const CODE=process.argv[2], OUT=process.argv[3]||'/tmp/shots';
fs.mkdirSync(OUT,{recursive:true});
const setMode=m=>fs.writeFileSync('/tmp/mock_mode.json',JSON.stringify(m));
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--host-resolver-rules=MAP mianshi.cherrypick.cc 127.0.0.1:8787','--unsafely-treat-insecure-origin-as-secure=http://mianshi.cherrypick.cc','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,permissions:['microphone'],
  userAgent:'Mozilla/5.0 (Linux; Android 12; NOH-AN00 Build/HUAWEINOH-AN00) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/99.0 Mobile Safari/537.36 HuaweiBrowser/14.0'});
 const p=await ctx.newPage();const logs=[];p.on('console',m=>logs.push(m.type()+': '+m.text()));p.on('pageerror',e=>logs.push('PAGEERROR: '+e.message));
 await p.goto('http://mianshi.cherrypick.cc/classic');
 await p.evaluate(()=>{localStorage.setItem('nosr',String(Date.now()));localStorage.setItem('lang','zh')});await p.reload();
 await p.evaluate(c=>EV(`login('${c}')`),CODE);await p.waitForTimeout(800);
 const st=async tag=>{const s=await p.evaluate(()=>EV(`({view:current,phase:iv&&iv.phase,hist:D.hist.length,runs:D.runs,status:document.querySelector('#ivSt').innerText,inpShown:!document.querySelector('#ivInp').classList.contains('hide'),inp:document.querySelector('#ivInp').value,live:document.querySelector('#ivLive').innerText,done:document.querySelector('#ivDone').innerText,alt:document.querySelector('#ivAlt')?[...document.querySelectorAll('#ivAlt button')].filter(b=>!b.classList.contains('hide')).map(b=>b.innerText).join(' | '):'n/a',q:document.querySelector('#ivQ').innerText,rep:current==='ivr'?document.querySelector('#v-ivr').innerText.slice(0,400):''})`));
  const srv=await p.evaluate(async()=>{const r=await fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},body:EV('JSON.stringify({code,device,lang})')});const j=await r.json();return {srvRuns:j.runs,srvHist:j.hist.length}});
  console.log('\n=== '+tag+' ===\n'+JSON.stringify({...s,...srv},null,1));await p.screenshot({path:`${OUT}/${tag}.png`,fullPage:true});};
 const open=async()=>{await p.evaluate(()=>EV('ivOpen(trackItem(D.tracks[0].id,0),false);ivPrep();ivAnswer()'));await p.waitForTimeout(2500)};
 await open();await st('0-recording');
 // A) 空转写
 setMode({stt:'[silence]'});
 await p.evaluate(()=>EV('ivSubmit()'));await p.waitForTimeout(2500);await st('A-empty-transcript');
 // A2) 转写服务报错
 await p.evaluate(()=>EV("document.querySelector('#ivReRec')&&document.querySelector('#ivReRec').click()"));await p.waitForTimeout(2500);
 setMode({stt_fail:1});await p.evaluate(()=>EV('ivSubmit()'));await p.waitForTimeout(3000);await st('A2-stt-error');
 await p.evaluate(()=>EV("document.querySelector('#ivReRec')&&document.querySelector('#ivReRec').click()"));await p.waitForTimeout(2500);
 // B) score 0 且缺 fix（拦截响应，模拟旧版/异常响应）
 setMode({});
 await p.route('**/api/iv/score',async r=>{await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({score:0,rubric:{},notes:{},skills:[],good_zh:'',next_zh:'',left:399})})});
 
 await p.evaluate(()=>EV('ivSubmit()'));await p.waitForTimeout(3000);await st('B-score0-nofix');
 await p.unroute('**/api/iv/score');
 // B2) 服务器 AI 只给 SCORE:0，没有改句
 setMode({score:'zero_nofix'});
 await p.evaluate(()=>EV("if(current!=='iv'){ivOpen(trackItem(D.tracks[0].id,0),false);ivPrep();ivAnswer()}"));await p.waitForTimeout(500);
 await p.evaluate(()=>EV(`if(iv.phase!=='answer')iv.phase='answer';recKill();var i=document.querySelector('#ivInp');i.classList.remove('hide');i.value="I am very interesting in data and I do many project so that is why I apply"`));
 await p.evaluate(()=>EV('ivSubmit()'));await p.waitForTimeout(3000);await st('B2-server-score0-nofix');
 // C) 同一题文字提交 → 完整反馈
 setMode({});
 await p.evaluate(()=>EV("if(current!=='iv'){ivOpen(trackItem(D.tracks[0].id,0),false);ivPrep();ivAnswer()}"));await p.waitForTimeout(500);
 await p.evaluate(()=>EV(`if(iv.phase!=='answer')iv.phase='answer';recKill();var i=document.querySelector('#ivInp');i.classList.remove('hide');i.value="I am very interesting in data and I do many project so that is why I apply for this analyst role at your company"`));
 await p.evaluate(()=>EV('ivSubmit()'));await p.waitForTimeout(3000);await st('C-text-submit');await p.screenshot({path:`${OUT}/C-viewport.png`});
 console.log('\nLOGS:\n'+logs.filter(l=>/error|PAGEERROR/i.test(l)).join('\n'));
 await b.close();
})();
