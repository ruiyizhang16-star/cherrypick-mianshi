// Google 登录：跳转带 state → 回调换 token → 新建/关联账号 → 票据换登录态 → 设备上限 → 密码登录提示
const fs=require('fs'),http=require('http');
const req=(method,p,b,h={})=>new Promise((res,rej)=>{const d=b?JSON.stringify(b):null;const r=http.request({host:'127.0.0.1',port:8787,path:p,method,headers:{host:'mianshi.cherrypick.cc','content-type':'application/json',...h}},x=>{let s='';x.on('data',c=>s+=c);x.on('end',()=>{let j=null;try{j=JSON.parse(s)}catch(e){}res([x.statusCode,j,x.headers,s])})});r.on('error',rej);if(d)r.write(d);r.end()});
const post=(p,b)=>req('POST',p,b);
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const setG=g=>fs.writeFileSync('/tmp/mock_mode.json',JSON.stringify({g}));
async function gLogin(inv,code='goodcode',badState){
 const [s,,h]=await req('GET','/auth/google'+(inv?'?inv='+inv:''));
 const loc=new URL(h.location),st=loc.searchParams.get('state'),ck=(h['set-cookie']||[])[0].split(';')[0];
 const [s2,,h2]=await req('GET','/auth/google/cb?state='+(badState?'x'+st.slice(1):st)+'&code='+code,null,{cookie:ck});
 return {s,loc,s2,to:h2.location,ck:h2['set-cookie']};
}
(async()=>{
 const T=Date.now();
 // 1 新用户 + 邀请码
 const dA='devA'+T;const [,ra]=await post('/api/yp/register',{email:'inviter'+T+'@t.com',pw:'123456',dev:dA});
 setG({sub:'s'+T,email:'new'+T+'@gmail.com'});
 let r=await gLogin(ra.me.inv);
 ok(r.s===302&&r.loc.host==='accounts.google.com'&&r.loc.searchParams.get('redirect_uri')==='http://mianshi.cherrypick.cc/auth/google/cb'&&r.loc.searchParams.get('scope')==='openid email','redirect to google '+r.loc.searchParams.get('redirect_uri'));
 ok(r.s2===302&&/^\/app\?new=1#\/g\/[0-9a-f]{48}$/.test(r.to),'callback -> ticket '+r.to);
 const tk=r.to.split('/g/')[1];
 let [s,j]=await post('/api/yp/gfinish',{ticket:tk,dev:'devG1'+T});ok(s===200&&j.tok&&j.email==='new'+T+'@gmail.com'&&j.me.hasPw===false,'gfinish gives token');
 [s,j]=await post('/api/yp/gfinish',{ticket:tk,dev:'devG1'+T});ok(s===400,'ticket single use: '+j.error);
 const tokG=j&&j.tok;
 // 邀请关系：新用户 ref = A（通过 admin 不好查，改查 A 的 invCount 在首付后才加；这里只验证能登录 + /api/yp/me）
 // 2 同一 Google 账号再登：不新建
 r=await gLogin();ok(/^\/app#\/g\//.test(r.to),'returning user no new=1 '+r.to);
 // 3 密码登录提示用 Google
 [s,j]=await post('/api/yp/login',{email:'new'+T+'@gmail.com',pw:'whatever',dev:'devG1'+T});ok(s===400&&/Google/.test(j.error),'pw login on google acct: '+j.error);
 // 4 设置密码（无原密码）后可以密码登录
 const tk2=r.to.split('/g/')[1];[s,j]=await post('/api/yp/gfinish',{ticket:tk2,dev:'devG1'+T});
 [s]=await post('/api/yp/password',{tok:j.tok,dev:'devG1'+T,pw:'abcdef'});ok(s===200,'set first password');
 [s,j]=await post('/api/yp/login',{email:'new'+T+'@gmail.com',pw:'abcdef',dev:'devG1'+T});ok(s===200&&j.me.hasPw===true,'pw login after set');
 // 5 已有邮箱账号用 Google 登录 → 关联到同一账号
 setG({sub:'link'+T,email:'inviter'+T+'@t.com'});r=await gLogin();[s,j]=await post('/api/yp/gfinish',{ticket:r.to.split('/g/')[1],dev:dA});
 ok(s===200&&j.me.inv===ra.me.inv,'links existing email account');
 // 6 设备上限
 setG({sub:'s'+T,email:'new'+T+'@gmail.com'});
 for(const n of [2,3]){r=await gLogin();await post('/api/yp/gfinish',{ticket:r.to.split('/g/')[1],dev:'devG'+n+T})}
 r=await gLogin();const tk4=r.to.split('/g/')[1];[s,j]=await post('/api/yp/gfinish',{ticket:tk4,dev:'devG4'+T});ok(s===409&&j.need==='device'&&j.devices.length===3,'4th device -> 409');
 [s,j]=await post('/api/yp/gfinish',{ticket:tk4,dev:'devG4'+T,rm:j.devices[0].id});ok(s===200&&j.tok,'remove device then ok with same ticket');
 // 7 错误情况
 r=await gLogin(null,'goodcode',true);ok(/gerr=state/.test(r.to),'bad state -> '+r.to);
 r=await gLogin(null,'badcode');ok(/gerr=fail/.test(r.to),'bad code -> '+r.to);
 setG({sub:'u'+T,email:'nv'+T+'@gmail.com',ev:false});r=await gLogin();ok(/gerr=email/.test(r.to),'unverified email -> '+r.to);
 setG({sub:'w'+T,email:'w'+T+'@gmail.com',aud:'other'});r=await gLogin();ok(/gerr=fail/.test(r.to),'wrong aud -> '+r.to);
 [s,,,]=await req('GET','/auth/google/cb?state=abc&code=goodcode');
 const [,,hh]=await req('GET','/auth/google/cb?state=abc&code=goodcode');ok(/gerr=state/.test(hh.location),'no cookie -> state error');
 const [,,,html]=await req('GET','/app');ok(/"google":true/.test(html),'app data google:true');
 const [,,,rb]=await req('GET','/robots.txt');ok(/Disallow: \/auth\//.test(rb),'robots disallow /auth/');
 setG({});
})();
