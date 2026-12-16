# 郎中闖江湖：圖片清單與生圖指令

圖片都在 `src/quacks/img/`，WebP、透明底。要換哪一張，就用**同檔名**覆蓋，再重新 `build.py`（網址會自動帶新的內容雜湊）。全部加起來不要超過 1 MB，目前約 595 KB。

## 想換得更好時，優先換這幾張

這幾張是用程式畫的，筆觸比其他圖（取自定案的設計稿）單純。

| 檔名 | 尺寸 | 內容 |
|---|---|---|
| `chip-p.webp` | 150×150（建議先生 1024×1024 再縮） | 幽靈之息籌碼 |
| `chip-k.webp` | 同上 | 瘋草籌碼 |
| `chip-y.webp` | 同上 | 曼德拉草籌碼 |
| `smoke.webp` | 300×286 | 爆鍋的煙 |

籌碼圖要包含圓形底和墨線外框，**右下角約三分之一留空**（網頁會在那裡即時寫上點數），圖上不要有數字或文字。

共用風格指令：

> Medieval illuminated manuscript marginalia, hand-inked dark brown outline with slightly uneven line weight, tempera and gouache colouring, fine hatching for shadow, warm parchment tones. A single round wooden game token seen straight from above, thin dark ink rim, centred, transparent background. The motif sits slightly up and to the left; keep the lower right third of the disc empty. No text, no numbers, no letters, no 3D render, no sticker outline, no chibi proportions.

各張的主題：

- 幽靈之息：`pale lavender disc (#E8D8F4) with violet rim (#7C4E9A); a thin shrouded ghost in profile blowing a curling breath of wind, hollow dark eyes, tattered hem`
- 瘋草：`near-black brown disc (#3E322B); a dried bundle of mugwort, feathery pale green leaves, cream roots tied at the bottom`
- 曼德拉草：`pale yellow disc (#FCEEBA) with ochre rim (#D6A61C); a mandrake root shaped like a gaunt human figure, arms raised, mouth open in a wail, dark hollow eyes, broad green leaves growing from the head, twisted hairy rootlets for hands and feet`
- 爆鍋的煙：`a rising pile of manuscript-style clouds, cream to light brown, each lobe with an inked spiral, dark outline, no background`

## 不能單獨換的圖

- `pot.webp`：鍋緣、藥水和一般格子的外框畫在同一張，格子位置和 `src/quacks/data.js` 的 `lay` 對齊。要換就兩個一起換。
- `fuse-full.webp`、`fuse-none.webp`：兩張的藤蔓和七顆櫻桃位置必須完全重疊，網頁用裁切寬度切換。
- `banner-blue.webp`、`banner-red.webp`：網頁取左半張再鏡射成右半張，左邊 96 像素是燕尾和花紋。

## 其他

鍋：`ear`（左把手，右邊鏡射）、`cell-ruby`（有紅寶石的格子）、`cell-last`（最後一格）、`next`（結算格）、`arrow`、`drop`（水滴）、`rat`（老鼠尾巴）。頁面：`margin`（頁邊藤蔓和兔子）、`rabbit`、`vine`、`book`、`cap`（郎字）、`wyvern`、`spark`、`paper`（紙紋，可無縫拼接）。圖示：`bag`、`hand`、`eye`、`coins`、`star`、`flask`、`flask-empty`、`ruby`、`shield-a`～`shield-d`、`chip-w`（櫻桃炸彈）、`chip-o`（南瓜）、`chip-g`（毒蜘蛛）、`chip-b`（烏鴉頭骨）、`chip-r`（毒蘑菇）。
