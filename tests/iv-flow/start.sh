#!/bin/bash
# 用法: start.sh <源码 coach-worker 目录>
set -e
SRC=$1; W=/tmp/wk; rm -rf $W; mkdir -p $W/src
cp $SRC/src/{worker_src.js,iv_server.js,pres_server.js,seo_server.js,app.html,admin.html,iv.html,iv_admin.html,scenarios.json,build.py,yp_bank.js,yp_jobs.js,yp_server.js,yp_app.html,yp.css} $W/src/
python3 -c "import sys;p=sys.argv[1];s=open(p).read();s=s.replace('if(c0)login(c0,true)}\n}','if(c0)login(c0,true)}\nwindow.EV=s=>eval(s);\n}');open(p,'w').write(s)" $W/src/iv.html
grep -c 'window.EV' $W/src/iv.html
python3 -I $W/src/build.py $W/src
sed -i 's#https://generativelanguage.googleapis.com#http://127.0.0.1:9999#g' $W/src/worker.js
cp $SRC/wrangler.toml.example $W/wrangler.toml
printf 'GEMINI_API_KEY=fake\nADMIN_PASSWORD=testpw\n' > $W/.dev.vars
