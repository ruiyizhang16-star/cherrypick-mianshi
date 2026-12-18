#!/bin/bash
# 用法: run_all.sh <coach-worker 目录> <截图目录>
pkill -f "wrangler.*dev" ; sleep 1
./start.sh $1 >/dev/null
(cd /tmp/wk && nohup npx -y wrangler@4 dev --local --port 8787 > /tmp/wr.out 2>&1 < /dev/null &)
for i in $(seq 1 40); do grep -q "Ready on" /tmp/wr.out 2>/dev/null && break; sleep 1; done
CODE=$(curl -s -X POST -H 'Host: mianshi.cherrypick.cc' -H 'content-type: application/json' localhost:8787/api/admin -d '{"password":"testpw","action":"create","kind":"interview","note":"claude-test","activate":false}' | python3 -c "import json,sys;print(json.load(sys.stdin)['codes'][0])")
echo CODE=$CODE
timeout 150 node repro.js $CODE $2 > /tmp/repro.out 2>&1; cat /tmp/repro.out
