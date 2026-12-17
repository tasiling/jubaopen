# 風聲：產圖清單與指令

視覺已定案：賽博龐克（黑白網點印刷人像＋白色全像線框圖示，冷銀白 #DDE5E8 為主色，紅方洋紅、藍方青藍、神秘人紫）。版面、牌框、按鈕、線路、標籤都用 CSS／SVG 畫好了，圖片由下面這些組成。

| 圖 | 比例 | 內容 | 檔名（src/fs/img/） |
|---|---|---|---|
| 角色圖一～三 | 橫式 3:2，3 欄 2 列 | 18 位角色 | `c-<角色>.webp`（頭像 216 像素）、`p-<角色>.webp`（大圖 460 像素） |
| 功能牌插圖 | 正方形，3 欄 3 列 | 9 種功能牌 | `f-<牌>.webp`，白色圖案、透明底（由黑底轉換） |
| 第二批功能牌 | 正方形，2 欄 2 列 | 增援、掉包、機密文件，加一張備用的秘密下達（`dev/f-order.webp`，還沒用到） | 同上；用 `tools/fs_art.py --more` 整理 |
| 開場標題圖 | 手機直式、電腦橫式各一張 | 風聲標題與三個陣營徽章 | `title-m.webp`、`title-pc.webp` |
| 牌桌背景 | 由標題圖自動做出來 | 壓暗、模糊，中間留空 | `bg-m.webp`、`bg-pc.webp` |

正式素材已經全部換上（18 位角色、9 張功能牌、背景、42 個圖示）。要重做時，把原圖交給 `tools/fs_art.py`：它會去掉人像的黃色色溫、切成座位頭像 `c-*` 和大圖 `p-*`、把功能牌轉成透明底、把圖示描成向量 `src/fs/icons.js`。

## 指令（附上電腦版和手機版兩張設計圖）

```
The two attached pictures are the final, approved design of my web game, a cyberpunk spy card game. The page layout is finished. I only need 5 separate art files in exactly the same style, without any interface.

HOW WE WORK
- One image per reply, then stop and wait for me. Make SHEET 1 now.
- When I write 「下一張」, make the next sheet. Do not skip or merge sheets.
- When I ask for a fix, change only the cell I name and keep everything else identical.
- Use the highest resolution you can output.
- Reply to me in Traditional Chinese, one short line.

RULES FOR EVERY IMAGE
- No interface, frames, rings, name plates, text, letters, numbers, writing on signs, logos, flags or watermark. No guns, no gore.
- Original design: do not imitate any existing game, film, novel or franchise.
- Everything stays inside its own cell. Nothing crosses into the next cell or is cut off.

RULES FOR THE CHARACTER SHEETS (1, 2 AND 3)
Copy the drawing style of the round portraits in the attached pictures: realistic black ink drawing with halftone dots and dry-brush shadows, printed on warm cream paper (#EDE3D3). Black and cream only, no other colour.
Landscape 3:2 image. 3 columns x 2 rows of equal square cells, divided by straight solid black lines. One person per cell, head and shoulders, the face large and in the centre, so that a circle cut from the middle of the cell shows the whole face and the main prop. All heads the same size. Plain cream paper behind each person, no scenery.
Natural adult faces, mostly East Asian, clearly different ages and builds, each one recognisable at 48 pixels. Not chibi, not sexualised. Where I write "as in the attached picture", keep the same face, hair and clothes.
Reading order: left to right, top row first.

SHEET 1
1. Nightclub singer, woman of 30, finger-waved hair, microphone: as in the attached picture
2. Pianist, man of 35, mechanical fingers at his ear: as in the attached picture
3. Cat burglar, woman of 25, sharp black bob, mechanical black cat: as in the attached picture
4. Ship's captain, man of 60, grey beard, worn captain's cap: as in the attached picture
5. Florist, woman of 35, hair loosely tied up, pruning shears raised beside her cheek, artificial flowers in front of her
6. Old tailor, man of 70, magnifying glasses with several lenses, tape measure round his neck

SHEET 2
1. Postman, man of 28, peaked cap, strap of a locked mailbag across his chest, honest open face
2. Rickshaw driver, man of 45, wide straw hat, rain cape, sun-worn grin
3. Shopkeeper, round man of 50, small round cap, long gown, abacus held up, polite calculating smile
4. Reporter, woman of 30, one eye is a camera lens, pencil behind her ear, notebook
5. Doctor, woman of 35, pale hooded coat, round glasses, gentle smile: as in the attached picture
6. Dancer, woman of 27, a feather fan of optical fibres covering the lower half of her face, sharp eyes above it

SHEET 3
1. Butler, man of 60, slicked silver hair, bow tie, white glove, a fine seam along his jaw so that he may be an android
2. University student, man of 21, messy hair, thick square glasses, scarf, a stack of leaflets
3. Codebreaker, woman of 33, large headphones, a transparent screen of simple geometric shapes before one eye
4. Priest, man of 50, plain black robe with a high collar, eyes closed, head bowed as if listening
5. Spymaster, man of 48, hat and long coat, under a black umbrella that throws a hard shadow over half of his face
6. Stage actress, woman of 36, one half of her face in full opera make-up, the other half bare

SHEET 4
Copy the style of the card pictures (padlock, eye, return arrow, mechanical hand, shield): white holographic wireframe objects with scanlines and small glitch fragments.
Square 1:1 image. 3 columns x 3 rows of equal square cells, no dividing lines. White and grey only, on a PURE BLACK (#000000) background. One object per cell, centred, filling about 75% of the cell. Reading order, top row first:
1. Padlock with a keyhole: as in the attached picture
2. A tiger mask being pulled away on a string
3. Mechanical hand catching a microchip: as in the attached picture
4. U-shaped return arrow: as in the attached picture
5. Mechanical eye: as in the attached picture
6. A microchip burning from one corner
7. Shield with a cross, cracking apart: as in the attached picture
8. A fishing hook with a microchip as bait
9. Three playing cards in a fan, the middle one breaking into glitch blocks

SHEET 5
Landscape 3:2 image, one full scene. Redraw only the background of the attached pictures: rainy near-future harbour city at night, old shop street in dark pink ink on the left, dark blue ink on the right, grey towers far behind in the middle, wet ground. Same ink-line and halftone technique.
Darker and calmer than in the attached pictures, because game information sits on top of it. The middle third is the quietest part, and must also work alone as a tall phone background. Shop signs are blank shapes. No people.

Start now with SHEET 1 only.
```

## 第二批功能牌的指令（附上現有 9 張功能牌的圖）

雙色牌不用圖：牌框和顏色標籤是 CSS 畫的。

```
The attached picture shows the 9 finished card illustrations of my web game, a cyberpunk spy card game. I need 4 more in exactly the same style, so that all 13 look like one set made by the same artist.

OUTPUT: one square 1:1 image, 2 columns x 2 rows of equal square cells, no dividing lines, one object per cell, centred, filling about 75% of the cell.
STYLE: white holographic wireframe objects on a PURE BLACK (#000000) background, white and grey only, fine grid, scanlines, a few glitch fragments. Simple bold outline, recognisable at 48 pixels.
1. REINFORCEMENT: a supply crate hanging under a wide open parachute
2. SWITCH: two identical briefcases, the right one breaking into glitch blocks, two curved arrows around them
3. SECRET FILE: a thick closed folder with a strap and a round blank seal, a few sheets with blackout bars sticking out
4. SECRET ORDER: an old telegraph key with three curved signal waves
No text, letters, numbers, logos, people or guns. Original design.
```
