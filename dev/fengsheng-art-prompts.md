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

## 第三版：人物與牌桌背景（2026-12-18，取代下面的角色圖和雨夜背景）

人物改成同一個時代的賽博龐克（2089 年的雨夜港口城市），不再混民初服裝；畫法維持黑白網點，介面的頭像都是照黑白做的。角色指令**不附圖**，附舊圖會被拉回舊造型。背景指令附上開場標題圖，只借顏色和氣氛。

收到圖之後：人物用 `tools/fs_art.py` 切頭像（每格的臉部位置要重新對一次），背景要做成 `bg-m.webp`、`bg-pc.webp`。

### 人物（3 張，每張 6 位）

```
I am making 18 character portraits for my web game, an original cyberpunk spy card game. Please draw them on 3 sheets, 6 portraits per sheet. No picture is attached on purpose: follow only the words below.

HOW WE WORK
- One sheet per reply, then stop and wait for me. Make SHEET 1 now.
- When I write 「下一張」, make the next sheet. Do not skip or merge sheets.
- When I ask for a fix, redraw only the cell I name and keep every other cell exactly the same.
- Use the highest resolution you can. Reply to me in Traditional Chinese, one short line.

THE WORLD (the same for all 18 people)
Everyone lives in the same place at the same time: a rainy East Asian harbour megacity in the year 2089, full of neon, data and surveillance. Everyone wears near-future clothing: technical fabrics, high collars, hoods, light padded panels, transparent rain gear, thin cables, small implants and visors. Each person's job is clear from ONE big prop or implant right next to the face.
Do NOT mix in any other era or genre: no 1920s to 1940s clothes or hairstyles, no qipao, long gowns, straw hats, top hats or bowler hats, nothing Victorian or steampunk (no brass, gears or clockwork), no fantasy, no medieval, no military uniforms, no armour suits, no giant robots.

DRAWING STYLE (identical in all 18 portraits, as if drawn by one artist on one day)
- Black ink illustration with halftone dot shading, like a high-contrast screen-printed comic, with realistic proportions.
- Pure black and pure white only. No colour, no grey wash, no paper texture, no yellow or cream tint.
- Plain pure white background (#FFFFFF) behind each person. No scenery.
- Light comes from the upper left in every portrait. Glowing parts (screens, lights, implants) are clean white shapes with a thin black outline.

LAYOUT
- Landscape 3:2 image: 3 columns x 2 rows of equal square cells, separated by straight solid black lines.
- One person per cell, head and shoulders, facing the viewer or in three-quarter view.
- The face is large and in the centre of the cell, eyes about 40% from the top. Every head is the same size.
- The prop or implant stays close to the face, so that a circle cut from the middle of the cell still shows the face and the prop.
- Nothing crosses into another cell or is cut off by the cell edge.
- Reading order: left to right, top row first.

PEOPLE
- Adults, mostly East Asian, with clearly different ages, face shapes, hairstyles and builds, each one recognisable as a tiny 48-pixel picture.
- Natural expressions. Not chibi, not sexualised, modest clothing for everyone.

NEVER, IN ANY CELL
Text, letters, numbers, writing on badges or screens, logos, symbols, religious symbols, flags, frames, name plates, watermark, guns or other weapons, blood.
Original designs only: do not imitate any existing game, film, anime, novel or franchise.

SHEET 1
1. Nightclub singer, woman of 30: short asymmetric bob, high-collared glossy jacket, a thin voice-amplifier band around her throat, a tiny floating microphone drone in front of her lips.
2. Keyboard musician, man of 35: short undercut, calm half-closed eyes, mechanical fingers raised beside his ear with thin cables to an earpiece, as if listening to a hidden signal.
3. Cat burglar, woman of 25: sharp black bob, a snug hood with two small cat-ear sensor fins, a mask over her nose and mouth, a small robotic black cat on her shoulder.
4. Ship's captain, man of 60: grey beard, deep wrinkles, a captain's cap with a slim visor display across the brim, a heavy waterproof coat with reflective stripes, one mechanical eye.
5. Rooftop gardener, woman of 35: hair tied up, a respirator hanging at her neck, a mechanical forearm holding a laser pruning tool upright beside her cheek, a few glowing leaves in front of her shoulder.
6. Old tailor, man of 70: thin white hair, a stacked magnifier with several lenses fixed over one eye, a glowing measuring tape around his neck, a needle-tipped mechanical finger raised near his chin.

SHEET 2
1. Courier, man of 28: honest open face, a cap with a small visor display, a padded jacket, a locked data case on a strap across his chest, a tiny delivery drone above his shoulder.
2. Driver of a three-wheeled electric taxi, man of 45: sun-worn grin, a transparent hooded rain poncho with light strips along its edge, driving goggles pushed up on his forehead.
3. Black-market trader, round man of 50: short hair, a head-mounted magnifier flipped up, a vest with many pockets and cables, holding up a holographic abacus of floating beads, polite calculating smile.
4. Reporter, woman of 30: messy ponytail, one eye replaced by a camera-lens implant, a hoodie, a small recording drone hovering beside her head.
5. Street-clinic doctor, woman of 35: gentle smile, round glasses with a thin display line, a pale hooded coat, a surgical mask pulled down under her chin, a stethoscope with digital earpieces.
6. Cabaret dancer, woman of 27: a folding fan of glowing optical fibres covering the lower half of her face, sharp eyes above it, a sleek high-collared outfit, a light-up hairpin.

SHEET 3
1. Android butler, man of 60: slicked silver hair, an immaculate high-collared suit, a fine seam along his jaw and temple that shows he is synthetic, one white-gloved hand raised politely with the palm out, as if showing a guest the door.
2. University student, man of 21: messy hair, thick square smart glasses, a long scarf, holding a stack of glowing e-paper leaflets.
3. Codebreaker, woman of 33: large over-ear headphones with small antennas, a transparent screen of simple geometric shapes floating in front of one eye, cables over her shoulder, intense focus.
4. Night confessor, man of 50: a plain black coat with a tall collar edged by a thin glowing line, eyes closed, head slightly bowed, a listening implant on one ear.
5. Spymaster, man of 48: a long high-collared coat, holding a black umbrella with a light strip along its rim; the umbrella throws a hard shadow over half of his face, where one mechanical eye glows.
6. Stage actress, woman of 36: a holographic opera mask projected over one half of her face, the other half bare, calm proud expression, a high-collared stage costume.

Start now with SHEET 1 only.
```

### 牌桌背景（附上開場標題圖）

```
The attached picture is the title art of my web game, an original cyberpunk spy card game. I need 2 background pictures for the game table. Take only the colours, the rain and the night mood from the attached picture. Do not copy its title, logo, emblems or layout.

HOW WE WORK
- One picture per reply, then stop and wait for me. Make PICTURE 1 now; when I write 「下一張」, make PICTURE 2.
- When I ask for a fix, change only what I name.
- Use the highest resolution you can. Reply to me in Traditional Chinese, one short line.

THE SCENE (both pictures)
An empty street in a rainy harbour megacity at night in the near future, seen from street level. Wet ground with soft reflections. Old shop fronts and stacked balconies with air conditioners and hanging cables on both sides, tall towers fading into fog far behind.
Colours: deep blue-black night, magenta-pink neon glow (#FF4FA8) on the left side, cyan neon glow (#3AC8FF) on the right side, cold silver-white (#DDE5E8) rain. Nothing yellow, orange or green.

IT IS A BACKGROUND (most important)
Cards, names and buttons will sit on top of it, so:
- Dark overall. The only bright areas are small neon edges near the left and right borders.
- The middle of the picture is the quietest part: dark, soft and simple, with no bright lights, no strong lines and no details that catch the eye.
- Everything is slightly out of focus, like a photo taken with a wide-open lens.
- Signs and screens are blank glowing shapes.

NEVER
People, animals, vehicles, text, letters, numbers, logos, symbols, flags, frames, watermark. Original design, not taken from any existing game or film.

PICTURE 1, for phones: tall 9:16 portrait. The street runs straight away from the viewer up the middle of the picture.
PICTURE 2, for computers: wide 16:9 landscape. The same street with the same colours in a wider view: the left and right edges carry the neon, the centre stays dark and empty.

Start now with PICTURE 1 only.
```

## 舊版指令（附上電腦版和手機版兩張設計圖）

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
