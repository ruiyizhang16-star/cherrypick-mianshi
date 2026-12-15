#!/bin/bash
# 用法: start.sh <coach-worker 目录>   起假 AI(9999) + 本地 worker(8787)
set -e
SRC=$(cd $1 && pwd); W=/tmp/ypw; rm -rf $W; mkdir -p $W/src
cp $SRC/src/*.js $SRC/src/*.html $SRC/src/*.css $SRC/src/*.json $SRC/src/build.py $W/src/
python3 -I $W/src/build.py $W/src
sed -i 's#https://generativelanguage.googleapis.com#http://127.0.0.1:9999#g; s#https://api.resend.com#http://127.0.0.1:9999#g' $W/src/worker.js
cp $SRC/wrangler.toml.example $W/wrangler.toml
printf 'GEMINI_API_KEY=fake\nADMIN_PASSWORD=testpw\nRESEND_API_KEY=fake\n' > $W/.dev.vars
pkill -f mock_gemini.js || true; pkill -f "wrangler.*dev" || true; sleep 1
nohup node $(dirname $0)/mock_gemini.js > /tmp/mock.out 2>&1 &
(cd $W && nohup npx -y wrangler@4 dev --local --port 8787 > /tmp/wr.out 2>&1 < /dev/null &)
for i in $(seq 1 60); do grep -q "Ready on" /tmp/wr.out 2>/dev/null && break; sleep 1; done
grep "Ready on" /tmp/wr.out
