#!/bin/bash
# 本地检查：重新打包 worker.js，确认和仓库里的线上版本一致，并做 JS 语法检查。
set -e
cd "$(dirname "$0")/.."
T=$(mktemp -d)
cp coach-worker/src/{worker_src.js,iv_server.js,pres_server.js,seo_server.js,app.html,admin.html,iv.html,iv_admin.html,scenarios.json,build.py,yp_bank.js,yp_server.js,yp_app.html,yp.css} "$T/"
python3 -I "$T/build.py" "$T"
if cmp -s "$T/worker.js" coach-worker/src/worker.js; then echo "OK  build 结果与 src/worker.js 一致"; else echo "DIFF build 结果与 src/worker.js 不一致（改了源码但没重新 build？）"; fi
cp "$T/worker.js" "$T/w.mjs"; node --check "$T/w.mjs" && echo "OK  worker.js 语法检查通过"
for f in coach-worker/src/app.html coach-worker/src/iv.html coach-worker/src/admin.html coach-worker/src/iv_admin.html; do
  python3 -I - "$f" "$T" <<'PY'
import re,sys,os
s=open(sys.argv[1]).read()
for i,m in enumerate(re.findall(r'<script>(.*?)</script>',s,re.S)):
    open(os.path.join(sys.argv[2],'x%d.js'%i),'w').write(m)
PY
  for j in "$T"/x*.js; do node --check "$j" || { echo "FAIL $f"; exit 1; }; rm "$j"; done
  echo "OK  $f 内联脚本语法检查通过"
done
python3 -c "import json;json.load(open('coach-worker/src/scenarios.json'))" && echo "OK  scenarios.json 合法"
python3 -m py_compile video-pipeline/render.py video-pipeline/lib/synth.py video-pipeline/lib/sneeze.py video-pipeline/heygen.py video-pipeline/lines.py && echo "OK  video-pipeline Python 语法检查通过"
for f in video-pipeline/episodes/*.json; do python3 -c "import json,sys;json.load(open(sys.argv[1]))" "$f"; done && echo "OK  剧本 json 合法"
rm -rf "$T"
