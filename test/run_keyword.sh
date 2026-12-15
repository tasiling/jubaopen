#!/bin/sh
# 關鍵字接唱的整合測試：用假的歌詞庫建一份小索引，另外開一個測試站（8801）
set -e
cd "$(dirname "$0")/.."
python3 build.py --auth-base http://localhost:8801/auth --token-base http://localhost:8801/token --itunes-base http://localhost:8801/itunes --deezer-base http://localhost:8801/deezer --preview-base http://localhost:8801/preview/ --resolve-gap 200 --lrclib-base http://localhost:8801/lrclibkw --url http://localhost:8801 --key test --out /tmp/mk2kw >/dev/null
pkill -f "fakefb.js 8801" || true
(bun test/fakefb.js 8801 /tmp/mk2kw > /tmp/fb8801.log 2>&1 &)
sleep 1.5
node tools/build_kw_index.js --base http://localhost:8801/lrclibkw --bank /tmp/mk2kw/bank.json --out /tmp/mk2kw/kwidx --max 60 --conc 4 2>/dev/null | tail -1
python3 test/e2e_keyword.py http://localhost:8801 /tmp/mk2kw
pkill -f "fakefb.js 8801" || true
