#!/bin/sh
# 出包魔法師角色分配的整合測試：另外開一個有開場標題的測試站（8802）
set -e
cd "$(dirname "$0")/.."
B=http://localhost:8802
python3 build.py --intro --auth-base $B/auth --token-base $B/token --itunes-base $B/itunes --deezer-base $B/deezer --preview-base $B/preview/ --resolve-gap 200 --lrclib-base $B/lrclib --url $B --key test --out /tmp/mk2intro >/dev/null
pkill -f "fakefb.js 8802" || true
(bun test/fakefb.js 8802 /tmp/mk2intro > /tmp/fb8802.log 2>&1 &)
sleep 1.5
BASE=$B python3 test/e2e_abraca_roles.py; R=$?
pkill -f "fakefb.js 8802" || true
exit $R
