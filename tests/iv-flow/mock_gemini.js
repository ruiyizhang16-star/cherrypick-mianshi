// 假 Gemini：读取 /tmp/mock_mode.json 决定返回什么
const http=require('http'),fs=require('fs');
const mode=()=>{try{return JSON.parse(fs.readFileSync('/tmp/mock_mode.json','utf8'))}catch(e){return {}}};
const GOOD=`SCORE: 6
CHECK: a=yes; b=no; c=yes; d=yes; e=no; s=yes; t=yes; r=no
NOTE1: 讲到了背景。
NOTE2: 还缺具体数字。
NOTE3: 结构清楚。
NOTE4: 可以更具体。
NOTE5: 结尾可以更有力。
GOOD: 结构清楚，开头直接回答了问题。
Q1: I am very interesting in data
HINT1: interesting 和 interested 用法不同
BETTER1: I'm really interested in data.
MEANING1: 我对数据很感兴趣
Q2: I do many project
HINT2: 名词单复数
BETTER2: I've worked on many projects.
MEANING2: 我做过很多项目
Q3: so that is why
HINT3: 结尾太弱
BETTER3: That's why I'm excited about this role.
MEANING3: 这就是我对这个岗位感兴趣的原因
NEXT: 下次加一个具体数字。`;
http.createServer((req,res)=>{let b='';req.on('data',d=>b+=d);req.on('end',()=>{
 const m=mode();fs.appendFileSync('/tmp/mock_log.txt',req.url+'\n');
 if(req.url.includes(':generateContent')&&m.stt_fail){res.writeHead(503);return res.end('{}')}
 if(req.url.includes(':generateContent')){ // 转写
  const t=m.stt??'I am very interesting in data and I do many project so that is why I apply';
  res.writeHead(200,{'content-type':'application/json'});return res.end(JSON.stringify({candidates:[{content:{parts:[{text:t}]}}]}))}
 let txt=GOOD;
 if(m.score==='zero_nofix')txt='SCORE: 0\nCHECK: \nGOOD: \nNEXT: ';
 if(m.score==='fail'){res.writeHead(500);return res.end('{}')}
 res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify({choices:[{message:{content:txt}}]}));
})}).listen(9999,()=>console.log('mock gemini :9999'));
