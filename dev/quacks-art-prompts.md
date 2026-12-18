# 古堡庸醫：圖片來源與補圖方式

畫面上的圖都在 `src/quacks/img/`（WebP），全部從 2026-12-18 的「完整美術包（含六位醫生）」切出來或直接取用，切圖程式是 `tools/quacks_art/run.py`：

```
python3 tools/quacks_art/run.py 美術包資料夾
```

會重切所有圖片和 `src/quacks/data.js`。全部圖片加起來不要超過 1 MB（目前約 1005 KB，已經接近上限；再加圖要先壓縮別的）。

## 各張圖從哪裡來

- 鍋子、格框、籌碼、旗幟按鈕、算命卡、蠟燭、金幣、藥瓶、袋子、手、書、裝飾花紋：電腦版與手機版定案設計稿
- 左側兔子 `margin.webp`（上半）和 `margin-r.webp`（下半）：電腦版設計稿左邊的插畫
- 爆鍋：`boom.webp`（蓋在鍋子上面的爆炸火焰，目前是美術包附的中空火焰圈）、`margin-rb.webp`（燒焦的兔子）、`dragon-fire.webp`（噴火的龍）都取自爆鍋設計稿
- 六位醫生肖像 `portraits/`：六位動物醫生總圖，對齊美術包附的 160px 去背版
- 最終排名的王冠藥瓶 `win.webp`、開場插畫 `intro.webp`、櫻桃炸彈籌碼 `chip-w.webp`、空藥瓶 `flask-empty.webp`、爆鍋的煙 `smoke.webp`、老鼠尾巴 `rat.webp`：美術包附的網頁用圖，直接轉成 WebP

美術包裡的 `rabbit` 單張兔子目前沒有用到（左側插畫已經有兔子）。

## 要補圖或換圖時

照同一個檔名、同樣的網頁尺寸存成 WebP（透明底的要保留透明），覆蓋後重新 `build.py`。如果這張圖不是從美術包切的，要把檔名加進 `tools/quacks_art/export.py` 的 `keep_old`，不然下次重跑切圖會被刪掉。

生圖時每一張都先貼這段共用風格，再接各自的主題：

> Medieval illuminated manuscript illustration in the same style as a finished game art set: hand-inked dark brown outlines with slightly uneven line weight, gouache and tempera colouring with fine hatching for shadow, raised gold-leaf details. Palette: deep indigo night blue (#0B1A31), lapis blue, vermilion red, warm amber orange, cream parchment, gold. Red five-petal flowers and curling blue acanthus leaves as ornament. No text, no letters, no numbers, no watermark, no 3D render, no glossy plastic look, no chibi proportions.

新增第七位以上的醫生時，沿用六位醫生的構圖：圓形徽章、金色邊框、深藍底配紅花藍葉、胸像、穿中世紀醫生或藥師的服裝。存到 `portraits/` 後，把名字加進 `src/quacks/view.js` 的 `DOCS` 清單。

## 待補：實心的爆鍋火焰（換掉 `boom.webp`）

- 現在的火焰圈中間是空的。網頁會把這張圖放在鍋子正上方、寬度約鍋子的 1.27 倍，鍋裡的格子和籌碼可以被火蓋住
- 原圖請生 1024×1024、透明背景；工具做不出透明背景的話，改用純色深藍底（#0A1830），之後去背
- 換上時縮成 660×660 的 WebP。圖片總量已經接近 1 MB 上限，這張盡量壓在 100 KB 左右
- 檔名一樣是 `boom.webp`，換好後要在 `tools/quacks_art/export.py` 改成用新圖，不然重跑切圖會被換回美術包的中空版

> Medieval illuminated manuscript illustration in the same style as a finished game art set: hand-inked dark brown outlines with slightly uneven line weight, gouache and tempera colouring with fine hatching for shadow, raised gold-leaf details. Palette: deep indigo night blue (#0B1A31), lapis blue, vermilion red, warm amber orange, cream parchment, gold. No text, no letters, no numbers, no watermark, no 3D render, no glossy plastic look. Subject: one solid round explosion seen straight from above, centred on a square canvas and filling about 90 percent of it, with NO empty hole in the middle. At the very centre a blinding pale-gold and white flash; around it dense, overlapping tongues of vermilion red, amber orange and gold flame swirling outward; splashes of molten amber potion; three or four small red cherry bombs with lit fuses flying outward; tiny four-point gold sparks; a few cream and soot-brown curled smoke puffs at the outer edge. Flames are thickest and fully opaque in the middle and become ragged, separate tongues at the rim. No cauldron, no pot, no ground, no characters. Transparent background outside the blast.

