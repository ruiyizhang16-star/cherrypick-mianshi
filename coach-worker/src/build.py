import json,sys
d=sys.argv[1]
w=open(d+'/worker_src.js').read()
w=w.replace('__APP_HTML__',json.dumps(open(d+'/app.html').read(),ensure_ascii=False))
w=w.replace('__ADMIN_HTML__',json.dumps(open(d+'/admin.html').read(),ensure_ascii=False))
w=w.replace('// __IV_SERVER__\n',open(d+'/iv_server.js').read())
w=w.replace('// __PRES_SERVER__\n',open(d+'/pres_server.js').read())
w=w.replace('// __SEO_SERVER__\n',open(d+'/seo_server.js').read())
import re
app=open(d+'/app.html').read();css=re.search(r'<style>\n(.*?)</style>',app,re.S).group(1);css=re.sub(r'\[data-site=iv\][^\n]*\n','',css)
ivp=open(d+'/iv.html').read().replace('/*__BASE_CSS__*/',css)
w=w.replace('__IV_HTML__',json.dumps(ivp,ensure_ascii=False))
w=w.replace('__IV_ADMIN_HTML__',json.dumps(open(d+'/iv_admin.html').read(),ensure_ascii=False))
w=w.replace('__SCENARIOS__',json.dumps(json.load(open(d+'/scenarios.json')),ensure_ascii=False))
open(d+'/worker.js','w').write(w)
