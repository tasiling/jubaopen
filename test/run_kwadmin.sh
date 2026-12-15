#!/bin/sh
# 在曲庫管理頁建歌詞索引（存進資料庫），再玩關鍵字接唱確認認得出歌；另外開一個測試站（8801），網站上沒有靜態索引
set -e
cd "$(dirname "$0")/.."
python3 build.py --auth-base http://localhost:8801/auth --token-base http://localhost:8801/token --itunes-base http://localhost:8801/itunes --deezer-base http://localhost:8801/deezer --preview-base http://localhost:8801/preview/ --resolve-gap 200 --lrclib-base http://localhost:8801/lrclibkw --url http://localhost:8801 --key test --out /tmp/mk2kwa >/dev/null
rm -rf /tmp/mk2kwa/kwidx
pkill -f "fakefb.js 8801" || true
(bun test/fakefb.js 8801 /tmp/mk2kwa > /tmp/fb8801.log 2>&1 &)
sleep 1.5
python3 test/e2e_kwadmin.py http://localhost:8801
python3 test/e2e_keyword.py http://localhost:8801 /tmp/mk2kwa keep
pkill -f "fakefb.js 8801" || true
