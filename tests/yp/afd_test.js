// 爱发电：生成链接 → Webhook 自动到账 → 重复通知不重复加 → 订单号手动领取 → 别人的订单领不走
const fs=require('fs');const U='http://127.0.0.1:8787';
const http=require('http');
const post=(p,b)=>new Promise((res,rej)=>{const d=JSON.stringify(b);const r=http.request({host:'127.0.0.1',port:8787,path:p,method:'POST',headers:{host:'mianshi.cherrypick.cc','content-type':'application/json','content-length':Buffer.byteLength(d)}},x=>{let t='';x.on('data',c=>t+=c);x.on('end',()=>res([x.statusCode,JSON.parse(t||'{}')]))});r.on('error',rej);r.end(d)});
const api=post;
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{
 const mk=async n=>{const dev='dev'+n+Date.now();const [,j]=await api('/api/yp/register',{email:n+Date.now()+'@t.com',pw:'123456',dev});return {tok:j.tok,dev,me:j.me}};
 const A=await mk('a'),B=await mk('b');
 const [s1,buy]=await api('/api/yp/buy',{tok:A.tok,dev:A.dev,plan:'ap',line:'job'});
 ok(s1===200&&/plan_id=p2/.test(buy.url)&&buy.tag==='YP-'+A.me.inv+'-ap','buy link '+(buy.url||JSON.stringify(buy)));
 const [,bj]=await api('/api/yp/buy',{tok:A.tok,dev:A.dev,plan:'job',line:'ap'});ok(/plan_id=p1/.test(bj.url)&&bj.tag==='YP-'+A.me.inv+'-job','job plan fixed line: '+bj.tag);
 const [sx]=await api('/api/yp/buy',{tok:A.tok,dev:A.dev,plan:'season'});ok(sx===400,'unconfigured plan rejected');
 const orders=[{out_trade_no:'202612150001',status:2,plan_id:'p2',total_amount:'49.00',show_amount:'49.00',remark:buy.tag,custom_order_id:buy.tag},
  {out_trade_no:'202612150002',status:2,plan_id:'p1',total_amount:'49.00',show_amount:'49.00',remark:''},
  {out_trade_no:'202612150003',status:2,plan_id:'p4',month:3,user_id:'buyerB',total_amount:'207.00',show_amount:'207.00',remark:'YP-'+B.me.inv+'-all'},
  {out_trade_no:'202612150004',status:2,plan_id:'p4',month:1,user_id:'buyerB',total_amount:'69.00',show_amount:'69.00',remark:''},
  {out_trade_no:'202612150005',status:2,plan_id:'p2',month:2,total_amount:'98.00',show_amount:'98.00',remark:buy.tag}];
 fs.writeFileSync('/tmp/afd_orders.json',JSON.stringify(orders));
 const hook=async otn=>(await post('/api/afdian/webhook',{ec:200,data:{type:'order',order:{out_trade_no:otn}}}))[1];
 ok((await hook('202612150001')).ec===200,'webhook ec 200');
 let [,m]=await api('/api/yp/me',{tok:A.tok,dev:A.dev});ok(m.me.ap.days===30&&m.me.job.days===0,'A ap +30 via webhook: '+m.me.ap.days);
 await hook('202612150001');[,m]=await api('/api/yp/me',{tok:A.tok,dev:A.dev});ok(m.me.ap.days===30,'duplicate webhook no double credit');
 ok((await hook('nope-0000')).ec===200,'unknown order still ec 200');
 await hook('202612150002'); // no tag -> pending
 let [s2,c]=await api('/api/yp/claim',{tok:A.tok,dev:A.dev,otn:'202612150002',line:'ap'});ok(s2===200&&c.added.days===30&&c.me.job.days===30,'A claims untagged 求职版 order -> job even if ap chosen: '+JSON.stringify(c.added||c));
 [s2,c]=await api('/api/yp/claim',{tok:B.tok,dev:B.dev,otn:'202612150002',line:'ap'});ok(s2===400,'B cannot claim A order: '+c.error);
 [s2,c]=await api('/api/yp/claim',{tok:A.tok,dev:A.dev,otn:'202612150003'});ok(s2===400,'A cannot claim order tagged for B: '+c.error);
 await hook('202612150003');[,m]=await api('/api/yp/me',{tok:B.tok,dev:B.dev});ok(m.me.ap.days===90&&m.me.job.days===90,'B all-in-one 3 months +90 both');
 await hook('202612150004');[,m]=await api('/api/yp/me',{tok:B.tok,dev:B.dev});ok(m.me.ap.days===120&&m.me.job.days===120,'auto-renew w/o tag credits same buyer +30: '+m.me.ap.days);
 [,m]=await api('/api/yp/me',{tok:A.tok,dev:A.dev});const a0=m.me.ap.days;await hook('202612150005');[,m]=await api('/api/yp/me',{tok:A.tok,dev:A.dev});ok(m.me.ap.days-a0===60,'2 months = +60: '+(m.me.ap.days-a0));
 [s2,c]=await api('/api/yp/claim',{tok:A.tok,dev:A.dev,otn:'999999999'});ok(s2===400,'missing order: '+c.error);
})();
