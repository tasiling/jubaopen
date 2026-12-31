#!/bin/sh
# 異變奇談的測試版：建置到暫存資料夾，並在 http://localhost:8800 打開（假的 Firebase，不碰正式資料）。改了圖或程式就再跑一次。
# 用法：sh tools/omen_try.sh
set -e
cd "$(dirname "$0")/.."; B=http://localhost:8800
python3 build.py --url $B --key test-key --auth-base $B/auth --token-base $B/token --itunes-base $B/itunes --out /tmp/mk2dist > /tmp/omen-build.log 2>&1 || { tail -5 /tmp/omen-build.log; exit 1; }
curl -s -o /dev/null --noproxy localhost $B/ || { nohup bun test/fakefb.js 8800 /tmp/mk2dist > /tmp/omen-server.log 2>&1 & sleep 2; }
curl -s -o /dev/null -w "測試版 $B 回應 %{http_code}\n" --noproxy localhost $B/
echo "有圖的主題：$(ls -d src/omen/img/*/cover.webp | xargs -n1 dirname | xargs -n1 basename | tr '\n' ' ')"
