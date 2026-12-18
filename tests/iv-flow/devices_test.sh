#!/bin/bash
# 兑换码设备规则：最多 3 台设备，同一时间最多 2 台在用（需要本地 worker 在 8787 运行，wrangler 工作目录 /tmp/wk）
H='Host: mianshi.cherrypick.cc'
C=$(curl -s -X POST -H "$H" -H 'content-type: application/json' localhost:8787/api/admin -d '{"password":"testpw","action":"create","kind":"interview","note":"claude-test","activate":false}' | python3 -c "import json,sys;print(json.load(sys.stdin)['codes'][0])")
login(){ printf "%s → " $1; curl -s -X POST -H "$H" -H 'content-type: application/json' localhost:8787/api/login -d "{\"code\":\"$C\",\"device\":\"$1\"}" | python3 -c "import json,sys;j=json.load(sys.stdin);print('OK' if j.get('ok') else j.get('error'))"; }
login device-aaaa; login device-bbbb; login device-cccc
echo "--- 把 aaaa 的最后使用时间改成 11 分钟前（模拟它已经停用）"
OLD=$(( $(date +%s%3N) - 660000 )); NOW=$(date +%s%3N)
(cd /tmp/wk && npx -y wrangler@4 d1 execute coach --local --command "UPDATE codes SET seen='{\"device-aaaa\":$OLD,\"device-bbbb\":$NOW}' WHERE code='$C'" >/dev/null 2>&1)
login device-cccc; login device-dddd
