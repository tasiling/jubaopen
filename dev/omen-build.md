# 異變奇談：把一個主題的圖放進遊戲

全零用別的產圖 AI 畫圖，把一個主題的 19 張圖打包傳來（例如 `OmenHall_Tomb_Art_19.zip`）。這份是從收到圖到上線的完整步驟。遊戲本身的說明在 `dev/omen-engine.md`，美術的決定在它的「美術」那一節，動手前先看過。

## 目前進度

- 有圖、已上線：深夜校園 `school`、山區溫泉旅館 `onsen`、歇業的遊樂園 `park`、深海研究站 `deep`。
- 有圖、在 `omen-engine`、等全零說「上線」：仙俠秘境 `realm`（2026-12-31 放好；東方古風組第一個有圖的主題，`.g-east` 的配色已經照它調過）、深山古寺 `temple`（2026-12-31 放好；配色沿用 `.g-east`，沒有另外調）。
- 等圖：博物館 `museum`、攝影棚 `studio`（現代懸疑，試畫板 A1）；古墓 `tomb`、客棧 `inn`（東方古風，B3）；修道院 `abbey`、馬戲團 `circus`、驛站 `caravan`（異國舊時代，C1）；妖怪夜市 `yokai`、巨人的廚房 `giant`、夢境 `dream`（奇幻童趣，D2）。
- 做完一個主題就把它移到上面那一行。

## 準備

1. 取得最新版：`git fetch origin '+refs/heads/*:refs/remotes/origin/*'`，切到 `omen-engine`，再把 `origin/main` 合併進來。別的對話也會更新這個專案，推送前要再做一次，不可以蓋掉別人的修改。
2. 工具（缺的才裝）：`pip install --break-system-packages pillow numpy playwright ncnn`、`bun`、Playwright 的 Chromium。
3. 放大圖片的模型。沒有它，圖在手機上會糊：

```
mkdir -p /tmp/up/m && curl -sL -o /tmp/up/r.zip https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesrgan-ncnn-vulkan-20220424-ubuntu.zip && unzip -q -o /tmp/up/r.zip 'models/*' -d /tmp/up/m
```

## 收到圖，先檢查

1. 壓縮檔解到新的空資料夾。檔名開頭就是主題代號，要有 19 張：`cover`、`zone-1～3`、`char-1～2`、`tile-1～5`、`event-1～5`、`item-1～3`。檔名對不上時，照產圖指令的順序認。
2. `node tools/omen_art.js /tmp/omen-prompts` 產生這個主題的產圖指令，當作對照清單。
3. **19 張原圖一張一張打開看**，逐格和清單比對：
   - 每一格畫的是不是清單寫的東西，順序對不對，有沒有少一格。
   - 文字寫了數量、少了什麼、開著或關著、枯了或壞了，圖有沒有照著畫。
   - 八位角色的姿態、頭的方向、視線是不是都不一樣；同一個人和清單的長相合不合。
   - 有沒有讀得出來的字、簽名；有沒有血、骨頭、蟲、蜘蛛、老鼠（家人怕老鼠和蟲）；角色有沒有畫成老人。
   - 有沒有整圈發光的邊、變形的手、破圖。
4. 和定案的試畫板並排比：`python3 tools/omen_see.py board 主題 圖片資料夾 /tmp/board.jpg`。沒有並排看過，不要說像不像。
5. 有問題時：
   - 圖和文字只差一點：提出文字怎麼改，由全零決定（遊戲文字要像一般遊戲會寫的話，不要用含蓄或有寓意的句子收尾）。改了文字要跑 `node tools/omen_text.js check 主題` 和 `node test/omen.test.js`；改的是名稱（標題會用到的字）時，重做標題字體 `python3 tools/omen_fonts.py`（要先裝 fonttools、brotli 和思源宋體）。
   - 某一格畫錯：寫好「只重畫這一張」的指令，連同要附的圖一起傳檔案給她。不要自己畫替代品，也不要用 Canva。其他格照樣先放進去。
   - 她只重畫一格、交回一張單格的圖時：把那張圖縮成和原圖一格一樣大，貼回原圖那一格的位置（只是換掉那一格，不要改畫面），再切一次那張圖。

## 放進遊戲

1. 切圖：`python3 tools/omen_cut.py 主題 圖片資料夾`（約 3 分鐘）。第一行要印出「Real-ESRGAN 動畫模型」。
2. 小頭像：`python3 tools/omen_see.py faces 主題 /tmp/faces.jpg`，看紅框有沒有框好每一張臉（臉在中間、頭髮和下巴都在框裡、八個人的臉差不多大）。在 `dev/omen-art/faces.json` 幫這個主題寫八組數字，再跑 `python3 tools/omen_cut.py 主題 圖片資料夾 --only char`。
3. 配色：同一組的第一個主題放進來時，照圖調 `src/omen/omen.css` 裡那一組的顏色（`.g-east`、`.g-west`、`.g-fancy` 是沒有圖的時候預估的）。字和底色的對比要夠。之後同組的主題顏色差很多時，用 `.omx.t-主題` 單獨調。
4. 介面零件（按鈕、圖塊的框、通道、擲骰盤、骰子）每組已經有一套。和場景明顯不搭才換，做法照深海研究站的金屬通道（`tools/omen_ui/kit.py`、`pack.py`、`.omx.t-deep`）；加了檔案要改 `test/e2e_omen.py` 裡介面素材的張數。
5. 主題清單、預載、打包都是自動的，放好圖不用改程式。

## 測試版和截圖

```
sh tools/omen_try.sh                                      # 建置測試版並打開 http://localhost:8800
python3 tools/omen_see.py shots 主題 /tmp/omen-shots      # 手機和電腦各拍一輪，另外有兩張總覽
python3 test/e2e_omen.py /tmp/omen-e2e art lobby parts pick
```

- 截圖自己先看過：圖有沒有被切掉重點、字看不看得清楚、手機版有沒有間隔、頭像對不對。看得出來的問題直接修好再給她看。
- 更新這份的「目前進度」和 `dev/omen-engine.md`，提交並推到 `omen-engine`。
- 把手機和電腦的截圖傳檔案給她，說明哪些測試有跑、哪些沒跑、有哪一格和文字對不上。

**她說「上線」之前，不可以動 `main` 和 `server-referee`。** `server-referee` 一推上去，正式網站就會更新。

## 她說「上線」之後

1. 再取得一次最新版，把 `omen-engine` 合併進 `main`（`--no-ff`），先不要推。
2. 用另一個工作目錄準備 `server-referee`：`git worktree add -B server-referee-local /tmp/sr origin/server-referee`，在裡面 `git merge --no-edit main`、`npm ci --prefix server`。
3. 在 `/tmp/sr` 照 README「伺服器版」那一段建置並啟動 8820 和 8821 兩個測試站，然後跑：

```
WS_FROM=/tmp/mf/x.js node test/server.test.mjs http://localhost:8820 http://localhost:8821
ONLY=主題 BASE=http://localhost:8820 python3 test/server_omen.py /tmp/omen-srv     # 先在檔案裡的主題清單加一行，例如 ("tomb", 2, 1)；人數要符合主題的最少人數
BASE=http://localhost:8820 python3 test/server_allmodes.py
```

4. 都通過才發布。建置用的網址和金鑰從 `docs/config.js` 讀，**不要寫進回覆、說明或新的檔案**：

```
conf() { node -e 'global.window={};require("./docs/config.js");process.stdout.write(window.MK_CONFIG[process.argv[1]])' "$1"; }; U=$(conf firebaseUrl); K=$(conf apiKey)
python3 build.py --url "$U" --key "$K" --out docs        # 在 main 上做，提交「重建 docs」再推 main
```

5. `main` 再合併進 `/tmp/sr`，在 `/tmp/sr` 執行 `python3 build.py --server --url "$U" --key "$K" --out /tmp/prod`，記下 `/tmp/prod/version.txt`，然後 `git push origin HEAD:server-referee`。`omen-engine` 也快轉到 `main` 一起推。
6. 等 Cloudflare 建置完（`gh api repos/tasiling/jubaopen/commits/提交編號/check-runs`），用瀏覽器打開 https://jubaopen.joytrove.workers.dev/version.txt ，版本和剛才記下的一樣才算上線。再到正式網站開一間測試房，選這個主題開始一局，確認圖都載得到，用完離開房間。
7. 回報哪些測試有跑、哪些沒跑。
