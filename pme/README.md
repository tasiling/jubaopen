# PME｜程序化推理案件引擎

可重複生成、驗證、儲存推理案件的純 TypeScript 引擎。每個案件都有唯一答案，而且只靠公開規則與線索就能推理出來。全程是確定性的邏輯運算，不呼叫任何生成式 AI。

- 引擎版本 4.1.0，預設世界包 mist-harbor 2.0.0，難度門檻 difficulty-v1.0（從第一版到現在沒有改過數字）
- 兩種玩法：單人調查、多人交換線索（2–6 人，可以有電腦玩家；交換規則有簡單、進階兩種）
- 兩個場景，各自可以加上證詞、共犯
- 沒有執行期相依套件；核心可在 Node、Bun、瀏覽器執行，同一個種子結果相同
- 遊戲畫面與連線在「娛樂聚寶盆」，不在這個資料夾

> **目前狀態**：簡單、普通、困難三級都達到驗收標準，詳見[驗收報告](reports/驗收報告.md)。

## 安裝與執行

需要 Node 22.18 以上（直接執行 TypeScript，不必先編譯）。

```bash
npm install            # 只安裝型別檢查工具
npm run check          # 型別檢查＋全部測試
npm run build          # 編譯到 dist/，供其他專案引用
npm run site           # 打包成娛樂聚寶盆用的單一檔案（../src/mystery/engine.js）
```

### 命令列工具

```bash
# 產生一案；省略 --seed 時用安全亂數
npm run pme -- generate --difficulty hard --seed demo-hard
npm run pme -- generate --difficulty normal --out a.private.json --public-out a.json --quiet

# 批次產生、驗證、入庫、統計
npm run pme -- batch --count 1000 --out-dir out/batch

# 稽核單案、整個案件庫，或規格書第 10 節的固定案例
npm run pme -- audit a.private.json --show
npm run pme -- audit out/batch/cases.private.jsonl
npm run pme -- audit --fixture section-10

# 檢查難度門檻在數學上是否可達
npm run pme -- feasibility --brute-force

# 指定世界包；舊版仍可重現
npm run pme -- generate --difficulty easy --pack mist-harbor-testimony --pack-version 1.0.0
npm run pme -- generate --difficulty normal --pack-version 1.0.0

# 交換線索的平衡模擬：每種設定 400 局，2、4 人，普通級，高手電腦；後面可以加世界包與交換規則
node tools/simulate-table.ts 400 2,4 normal hard mist-harbor-accomplice advanced
```

結束代碼：0 成功；1 產生失敗、驗證不通過或批次目標未達；2 用法錯誤。`npm run pme -- help` 有全部選項。

`tools/independent_check.py` 是另外用 Python 重寫的複核程式，不引用引擎的程式碼，支援全部規則版本與發牌結果（`tools/export-tables.ts` 匯出）；`tools/make-examples.ts` 重新產生示範案件與抽查表（寫到 `examples/` 與 `reports/`）。

## 在程式中使用

```ts
import { DEFAULT_PACK, generateCase, toPublicCase, startSolo, buyClue, submitAccusation } from 'pme-engine';

const r = generateCase({ packId: 'mist-harbor', packVersion: DEFAULT_PACK.version, seed, difficulty: 'hard', maxAttempts: 500 });
if (!r.ok) throw new Error(r.error.code);          // 失敗就是失敗，沒有替代案件

const started = startSolo(r.value, DEFAULT_PACK);  // 在伺服器執行
if (started.ok) {
  const { session, event, view } = started.value;  // event、view 可以送給玩家；session 不行
  const bought = buyClue(session, 'offer-01');
}
```

| 函式 | 用途 |
|---|---|
| `validatePack(pack)` | 檢查世界包的結構與規則 |
| `buildUniverse(pack)` | 枚舉公開規則允許的全部世界 |
| `generateCase(config)` | 產生一個通過全部驗證的案件，或回傳失敗原因統計 |
| `solve(universe, clues)` | 精確求解：剩下哪些世界、哪些答案 |
| `solveLikeHuman(pack, clues)` | 人類推理模擬：推理步驟與深度 |
| `validateCase(case, pack)` | 不相信案件自帶的報告，全部重算 |
| `renderClue(clue, pack, locale)` | 線索文字（`zh-Hant`、`en`） |
| `toPublicCase(case, pack, locale)` | 以白名單產生可公開的資料 |
| `startSolo`、`buyClue`、`submitAccusation`、`resumeSolo` | 單人調查 |
| `generateTable`、`startExchange`、`askAbout`、`answerAsk`、`chooseOffer`、`accuse`、`exchangeView` | 多人交換線索 |
| `botAsk`、`botAnswer`、`botChoose`、`botAccuse` | 電腦玩家（新手、高手） |
| `CaseLibrary` | 案件庫：`draft → validated → published → retired`，重複案件不入庫 |

## 世界包與規則版本

| 世界包 | 規則 | 內容 | 可能世界／答案 |
|---|---|---|---|
| `mist-harbor` 1.0.0、1.1.0 | v1 | 最初的版本，物件和房間無關；保留給舊案件 | 576／96 |
| `mist-harbor` 2.0.0（預設） | v2 | 四個房間各放一件物件，使用的就是案發地點裡的那一件 | 4,608／128 |
| `mist-harbor-testimony` 1.0.0 | v3 | v2 加上證詞 | 4,608／128 |
| `night-train` 1.0.0 | v4 | 夜行列車：五節車廂、四個人，一節是空的 | 23,040／160 |
| `night-train-testimony` 1.0.0 | v5 | v4 加上證詞 | 23,040／160 |
| `mist-harbor-accomplice` 1.0.0 | v6 | v2 加上共犯 | 6,912／256 |
| `mist-harbor-testimony-accomplice` 1.0.0 | v7 | v3 加上共犯 | 6,912／256 |
| `night-train-accomplice` 1.0.0 | v8 | v4 加上共犯 | 32,256／320 |
| `night-train-testimony-accomplice` 1.0.0 | v9 | v5 加上共犯 | 32,256／320 |
| `cruise`、`-testimony`、`-accomplice`、`-testimony-accomplice` 1.0.0 | v4、v5、v8、v9 | 郵輪謎案：五處場所沿著船身圍成一圈、四個人，一處是空的 | 23,040／160；有共犯 34,560／320 |
| `island`、`-testimony`、`-accomplice`、`-testimony-accomplice` 1.0.0 | v2、v3、v6、v7 | 靜僻孤島：五個人、五處地點，山莊在中間連到其他四處 | 144,000／250；有共犯 201,600／500 |
| `five-test`、`-testimony`、`-accomplice`、`-testimony-accomplice` 1.0.0 | v2、v3、v6、v7 | 五人測試世界：五個人、五個房間，每間一人一件物件；不在遊戲等待室列出 | 144,000／250；有共犯 236,160／650 |

**規模**：物件也放在房間裡的規則（v2 以後）最多五人、五個房間，所以能做「四人四間」「四人五間（一間空的）」「五人五間」。五人六間有 864,000 個世界，瀏覽器算不動。地圖不必排成一列，`edges` 可以是任何連通的形狀（例如圍成一圈、中庭連到四間）。

各規則版本的差異集中在 `engine/versions.ts` 的 `featuresOf`；其他模組只看特徵，不比對版本名稱。

**證詞**：每名嫌疑人各有一句。兇手說的一定是假話，其他人說的一定是真話。條件式是 `SAID(說話的人, 內容)`，不會增加可能世界。組牌時要求：拿掉全部證詞，就不能確定兇手是誰。

**共犯**：可能有一名，也可能沒有。有的話，他和兇手有同一個動機（這個動機同時在兩人的清單裡），而且調查時點就在案發地點隔壁；有證詞時，他說的也一定是假話。答案多一欄 `accompliceId`，沒有共犯時是 `none`。組牌時，有共犯和沒有共犯的案件用完全相同的結構（共犯線索的張數與費用、動機二選一的張數），玩家不能從卡背猜出有沒有共犯。

## 公開推理規則

以下是共通的部分。`renderPublicRules(pack)` 會依世界包產生完整文字，玩家端必須全部顯示。

1. 兇手只有一人；v6–v9 可能另有一名共犯，其他版本沒有。動機必須是該人物的合法動機。
2. 使用的物件只有一件。
3. 調查時點，每個人都在不同的房間。v4、v5、v8、v9 剛好有一間是空的，其他版本每間剛好一人。
4. 案發地點就是兇手當時所在的房間。
5. 除了兇手和共犯的證詞，所有線索都是真的；「或」表示至少一項成立。

## 交換線索（規則 exchange-2）

每人發幾張線索，其餘放進檔案櫃。以下是簡單規則。輪到的人選一個人物、房間、物件或共犯詢問；其他人同時決定要不要拿出一張提到它的線索，詢問的人只看得到點數。

- 選一份，用自己手上相同點數以上的線索交換。看過的內容會留著，線索本身換主人。
- 沒有人提供或不想換，就從檔案櫃抽一張。
- 檔案櫃空了以後，整整一輪都沒有人得到新線索，就公開最少人看過的那一張，牌局不會卡住。
- 隨時可以指控，第一個答對的人獲勝。答錯要公開自己的一張線索，並失去下一次詢問。

**進階規則**（`startExchange(…, 'advanced')`）和簡單規則的差別：

| | 簡單 | 進階 |
|---|---|---|
| 一次問幾個對象 | 1 | 2 |
| 每個人拿出幾張 | 最多 1 | 不限，每張至少提到其中一個對象；對方只看得到總點數 |
| 一次和幾個人換 | 1 | 不限，每一份各用不同的線索支付，全部一次成交 |
| 完全沒有人提供時 | 抽 1 張 | 抽 3 張 |

補充線索都是真的，而且逐張檢查，不會讓案件比原本的難度更簡單。`exchangeView` 只回傳該玩家看過或已公開的內容；電腦玩家也只用自己看過的線索推理。

## 資料欄位

**私有案件 `PrivateCase`**（含答案，只能放伺服器）

| 欄位 | 內容 |
|---|---|
| `visibility` | 固定為 `PRIVATE` |
| `id` | 由種子與版本雜湊而成，不含答案資訊 |
| `seed`、`attempt` | 重現用；外洩等於外洩答案 |
| `truth`、`world` | 答案（四欄；有共犯規則時五欄）與所有人的真實位置 |
| `deck` | 線索：模板、參數、條件式、主題、費用 |
| `offers` | 公開編號與線索的對照 |
| `budget`、`targetCost` | 全部買齊的費用；評分用目標費用（最低費用＋3） |
| `signatures` | 案件、答案、牌組三種指紋，洗牌不影響 |
| `report` | 驗證報告：世界數、答案數、最小證明、難度指標、推理步驟、版本 |

**公開案件 `PublicCase`**：只有 `id`、世界包與規則版本、`publicRules`、`difficulty`、`offers`（編號、費用、主題）、`budget`、`targetCost`。

## 難度

| 級別 | 唯一解最少卡數 | 其他條件 |
|---|---|---|
| 簡單 | 3–4 | 人類規則解得完；空間推理不超過一層 |
| 普通 | 5–6 | 有用到位置線索、深度至少 2 的推理鏈 |
| 困難 | 7 以上 | 最淺完整證明至少 3 層；直接類卡不能單獨破案 |

**深度怎麼算**：線索字面內容是 0，每推一步加 1，取最淺的完整證明。同一個變數在同一層的排除合併成一步，寫法和規格第 10 節的範例相同；這樣只會低估深度，不會墊高難度。

**牌組張數**：四人以下的世界包 8–12 張；五人的世界包 10–16 張，因為要排除的可能多了三十倍，困難級常要十二張以上才湊得出唯一解。分級門檻（上表）不變。共犯規則固定的最低證明費用，五人抽樣後最常見的數字和四人相同，所以共用。交換線索時，五人的牌局檔案櫃多放四張，每個詢問對象才補得到兩張以上的線索。

**組牌時另外加的要求**（比規格嚴，門檻本身沒有更動）：至少兩條推理路線；沒有互相涵蓋的卡；普通與困難一定要用到位置線索；簡單的證明最多 2 層、普通最多 3 層（有證詞、有共犯時各多一層，因為要先判斷真假、多找一個人）；同一人物的同類線索最多兩張。

## 結構

```text
engine/
  world/          世界包、驗證、枚舉
  constraints/    邏輯語法與判定
  clues/          模板、文字、線索池
  solver/         精確求解、最小證明、人類推理、證明檢查、推理文字
  generator/      真相、組牌、案件組裝、多人發牌
  difficulty/     門檻與指標
  validation/     案件驗證、側信道抽查
  session/        單人調查、交換線索、電腦玩家
  serialization/  公開資料
  store/          案件庫
  cli/            命令列工具（只有這裡和測試使用 Node 功能）
  tests/          a–h 依規格第 13 節編號；i 交換線索；j 證詞與夜行列車；k 共犯與進階交換
tools/            打包、示範案件、平衡模擬、Python 獨立複核
reports/          驗收報告與批次數據
```

## 擴充

- **新世界**：在 `engine/world/packs/` 新增世界包並登記到 `index.ts`。物件也放在房間裡的規則（v2 以後）最多五人、五個房間，因為可能世界會暴增。內容有變就升版，不要改已發布的版本。
- **加速**：遮罩用每個世界的整數表算（`worldTable`）；組牌和補線索時，排除樣式逐張累加（`PatternTracker`），捷徑檢查只看新卡排除不了的世界。這些都只是算法，產生的案件和牌局和逐世界重算完全相同（測試 L02–L05 比對）。
- **新模板**：在 `engine/clues/templates.ts` 新增，同時補上文字快照；測試會自動檢查文字與條件是否引用相同的實體。
- **新規則**（例如時間點）：必須同時更新公開規則、邏輯語法、世界枚舉、兩個求解器與測試，並另立規則版本。
- **任何會改變案件內容的修改**都要升 `engine/versions.ts` 的版本；固定雜湊測試會提醒。

## 安全注意事項

- 正式種子要用安全亂數（命令列省略 `--seed` 就是）。種子若可猜，任何人都能重跑引擎得到答案。
- 私有檔案一律以 `.private.json` 或 `.private.jsonl` 結尾，不要放進靜態網站、前端程式或公開日誌。
- 把完整案件放進瀏覽器，懂技術的玩家就看得到答案；娛樂聚寶盆目前就是這樣，適合家人朋友玩，不適合競賽或排行榜。
- 核心程式避開 iOS 15.4 以前沒有的功能；`npm run site` 的打包目標是 Safari 12。
