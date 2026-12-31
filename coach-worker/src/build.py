import json,sys,re
d=sys.argv[1]
w=open(d+'/worker_src.js').read()
w=w.replace('__APP_HTML__',json.dumps(open(d+'/app.html').read(),ensure_ascii=False))
w=w.replace('__ADMIN_HTML__',json.dumps(open(d+'/admin.html').read(),ensure_ascii=False))
w=w.replace('// __IV_SERVER__\n',open(d+'/iv_server.js').read())
w=w.replace('// __PRES_SERVER__\n',open(d+'/pres_server.js').read()+open(d+'/slang.js').read())
w=w.replace('// __SEO_SERVER__\n',open(d+'/seo_server.js').read())
import re
w=w.replace('// __YP_BANK__\n',open(d+'/yp_bank.js').read()+open(d+'/yp_jobs.js').read()+open(d+'/yp_jobs2.js').read()+open(d+'/yp_jobs3.js').read()+open(d+'/yp_kira.js').read())
w=w.replace('// __YP_PROGS__\n',open(d+'/yp_progs.js').read())
w=w.replace('// __YP_SERVER__\n',open(d+'/yp_server.js').read()+open(d+'/yp_alipay.js').read()+open(d+'/yp_nowpay.js').read()+open(d+'/yp_geo.js').read()+open(d+'/ys_server.js').read())
app=open(d+'/app.html').read();css=re.search(r'<style>\n(.*?)</style>',app,re.S).group(1);css=re.sub(r'\[data-site=iv\][^\n]*\n','',css)
ivp=open(d+'/iv.html').read().replace('/*__BASE_CSS__*/',css)
w=w.replace('__IV_HTML__',json.dumps(ivp,ensure_ascii=False))
w=w.replace('__IV_ADMIN_HTML__',json.dumps(open(d+'/iv_admin.html').read(),ensure_ascii=False))
w=w.replace('__SCENARIOS__',json.dumps(json.load(open(d+'/scenarios.json')),ensure_ascii=False))
ypcss=open(d+'/yp.css').read()
w=w.replace('__YP_CSS__',json.dumps(ypcss,ensure_ascii=False))
w=w.replace('__YP_APP_HTML__',json.dumps(open(d+'/yp_app.html').read().replace('/*__YP_CSS__*/',ypcss),ensure_ascii=False))
import base64,os
def _b(n): return base64.b64encode(open(d+'/brand/'+n,'rb').read()).decode()
def _t(n): return open(d+'/brand/'+n).read()
BR={s:{'mark':_t(s+'-mark.svg'),'svg':_t(s+'-favicon.svg'),'ico':_b(s+'-favicon.ico'),'png':{k:_b(f'{s}-{k}.png') for k in ('180','192','512')}} for s in ('yd','ys')}
w=w.replace('// __BRAND__\n','const BRAND = '+json.dumps(BR,ensure_ascii=False)+';\n')
import hashlib
w=w.replace('__BUILD_ID__',hashlib.sha1(w.encode()).hexdigest()[:12])
# 观象（guanxiang）网站通过 Service binding 调用的支付入口：放在文件最后，和线上一致
w=w+'\n'+open(d+'/gx_entry.js').read()
open(d+'/worker.js','w').write(w)
