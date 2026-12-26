#!/bin/bash
# 用法: start.sh <coach-worker 目录>   起假 AI(9999) + 本地 worker(8787)
set -e
SRC=$(cd $1 && pwd); W=/tmp/ypw; rm -rf $W; mkdir -p $W/src
cp $SRC/src/*.js $SRC/src/*.html $SRC/src/*.css $SRC/src/*.json $SRC/src/build.py $W/src/ && cp -r $SRC/src/brand $W/src/
python3 -I $W/src/build.py $W/src
sed -i 's#https://generativelanguage.googleapis.com#http://127.0.0.1:9999#g; s#https://afdian.com/api/open#http://127.0.0.1:9999/api/open#g; s#https://api.resend.com#http://127.0.0.1:9999#g; s#https://oauth2.googleapis.com/token#http://127.0.0.1:9999/gtoken#g; s#https://api.indexnow.org#http://127.0.0.1:9999#g; s#https://www.bing.com/indexnow#http://127.0.0.1:9999/indexnow#g' $W/src/worker.js
cp $SRC/wrangler.toml.example $W/wrangler.toml
cat > $W/.dev.vars <<'VARS'
GEMINI_API_KEY=fake
ADMIN_PASSWORD=testpw
RESEND_API_KEY=fake
AFDIAN_USER_ID=afduser
AFDIAN_TOKEN=tok123
GOOGLE_CLIENT_ID=gcid
GOOGLE_CLIENT_SECRET=gsec
AFDIAN_PLANS='{"job":{"id":"p1","price":"49"},"ap":{"id":"p2","price":"49"},"all":{"id":"p4","price":"69"}}'
VARS
pkill -f mock_gemini.js || true; pkill -f "wrangler.*dev" || true; sleep 1
nohup node $(dirname $0)/mock_gemini.js > /tmp/mock.out 2>&1 &
(cd $W && nohup npx -y wrangler@4 dev --local --port 8787 > /tmp/wr.out 2>&1 < /dev/null &)
for i in $(seq 1 60); do grep -q "Ready on" /tmp/wr.out 2>/dev/null && break; sleep 1; done
grep "Ready on" /tmp/wr.out
