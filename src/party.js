// 派對玩法：年代排排站、誰是臥底、一字提示、哼唱猜歌、關鍵字接唱
// 每個玩法提供 start / act / timer / view，狀態放在 room.ms，交接時跟著存檔
(function (E) {
  var Room = E.Room, shuffle = E.shuffle, pick = E.pick, fail = E.fail, norm = E.norm, lyricNorm = E.lyricNorm;

  // ───────── 共用工具 ─────────
  function online(room) { return room.players.filter(function (p) { return p.connected !== false; }); }
  function name(room, id) { var p = room.player(id); return p ? p.name : "?"; }
  function addScore(room, id, n) { room.scores[id] = (room.scores[id] || 0) + n; }
  function finish(room, text) {
    room.clearTimer();
    room.status = "ended";
    var best = null;
    room.players.forEach(function (p) { if (!best || (room.scores[p.id] || 0) > (room.scores[best.id] || 0)) best = p; });
    room.winnerId = best ? best.id : null;
    room.addLog(text);
  }
  function cleanText(t, max) { return String(t == null ? "" : t).replace(/\s+/g, " ").trim().slice(0, max); }
  function sameWord(a, b) { a = norm(a); b = norm(b); return !!a && a === b; }
  function shareChar(a, b) {
    var x = Array.from(norm(a)), y = norm(b);
    return x.some(function (c) { return y.indexOf(c) >= 0; });
  }
  function songBrief(s) { return { id: s.id, title: s.title, artist: s.artist, year: s.year || 0, art: s.art || "" }; }
  var ANS_SEC = 11; // 公布答案、播原曲時停留的秒數
  function clipOf(room, s, before, after, lead) {
    if (!s.preview) return null;
    var stop = Number(s.stopAt) || 15;
    return { at: room.now() + (lead || 2500), from: Math.max(0, stop - before), to: Math.min(29.5, stop + after), url: s.preview };
  }
  function titleOptions(room, song, n) {
    var others = shuffle(room.songs.filter(function (s) { return s.id !== song.id && norm(s.title) !== norm(song.title); }));
    var same = others.filter(function (s) { return s.cat === song.cat; });
    var picked = [], seen = {};
    seen[norm(song.title)] = 1;
    same.concat(others).some(function (s) {
      if (picked.length >= n - 1) return true;
      if (seen[norm(s.title)]) return false;
      seen[norm(s.title)] = 1;
      picked.push(s);
      return false;
    });
    return shuffle(picked.concat([song])).map(function (s) { return { id: s.id, title: s.title, artist: s.artist }; });
  }
  function songById(room, id) { return room.songs.filter(function (s) { return s.id === id; })[0]; }
  // 動作資料裡的清單：可能是陣列、{0:..,1:..} 物件或逗號字串
  // 關鍵字接唱：唱的內容（扣掉自己報的歌名）裡要聽得到關鍵字，而且至少 6 個字；不然交給大家投票
  // 關鍵字接唱：唱的內容要有關鍵字（出現在歌名那段也算），歌名以外至少要唱六個字
  function kwSang(tr, word, titles) {
    var t = E.lyricTokens(tr), mask = E.titleMask(t, titles), W = E.lyricTokens(word);
    if (!W.length || t.filter(function (x, i) { return !mask[i]; }).length < 6) return false;
    return t.join("|").indexOf(W.join("|")) >= 0;
  }
  // 再由房主的瀏覽器查這首歌的歌詞來比對（結果用 checked() 交回來），確認真的是在唱這首歌
  var KW_LYRIC_OK = 0.45;
  function kwNewCheck(ms, title, tr) { ms.check = { id: Math.random().toString(36).slice(2, 10), title: title, transcript: tr, word: ms.word }; }
  // res = { found, best: { title, artist, id, score, hasWord }, noIndex }
  // 有報歌名（title）：查那首歌；沒報歌名：用歌詞索引從歌單裡認出是哪首
  function kwJudge(res, title, word) {
    var b = res && res.best;
    if (res && res.noIndex) return { pass: false, soft: true, note: "歌詞索引尚未準備完成，系統無法辨識歌曲，請所有玩家判定" };
    if (!res || !res.found || !b) return { pass: false, soft: true, note: title ? "查無〈" + title + "〉的歌詞，請所有玩家判定" : "系統無法辨識是哪首歌（可能不在歌單中），請所有玩家判定" };
    var song = { title: b.title || title, artist: b.artist || "", id: b.id || "" };
    if (b.score >= KW_LYRIC_OK && b.hasWord) return { pass: true, song: song };
    if (b.score >= KW_LYRIC_OK) return { pass: false, soft: !title, song: song, note: "〈" + song.title + "〉的歌詞中找不到「" + word + "」，請所有玩家判定" };
    return { pass: false, soft: !title, note: title ? "演唱內容與〈" + song.title + "〉的歌詞不符，請所有玩家判定" : "系統無法比對出是哪首歌，請所有玩家判定" };
  }
  function songLine(song) { return song ? "〈" + song.title + "〉" + (song.artist ? "（" + song.artist + "）" : "") : ""; }
  function listOf(v) {
    if (Array.isArray(v)) return v.slice();
    if (v && typeof v === "object") return Object.keys(v).sort(function (a, b) { return a - b; }).map(function (k) { return v[k]; });
    if (typeof v === "string") return v.split(",").filter(Boolean);
    return [];
  }
  function bannerOf(room, text, sub) { room.banner = { seq: (room.banner ? room.banner.seq : 0) + 1, text: text, sub: sub || "" }; }

  // ═════════ 年代排排站（參考 HITSTER）═════════
  var TL = { place: 35, steal: 12, reveal: 6, tokens: 2, maxTokens: 5 };
  Room.modes.timeline = {
    name: "年代排排站", minPlayers: 1, needsSongs: true, songLists: ["deck"],
    start: function (room) {
      var pool = shuffle(room.songs.filter(function (s) { return s.year > 1900 && s.preview; }));
      if (pool.length < room.players.length * 3 + 5) fail("有年份和原曲片段的歌太少，請在房間設定中多選一些主題或歌手");
      var ms = room.ms;
      ms.goal = Math.max(3, Math.min(15, Number(room.settings.questions) || 8));
      ms.deck = pool.map(function (s) { return s.id; });
      ms.lines = {};
      ms.tokens = {};
      shuffle(room.players);
      room.players.forEach(function (p, i) {
        p.seat = i;
        var s = songById(room, ms.deck.shift());
        ms.lines[p.id] = [songBrief(s)];
        ms.tokens[p.id] = TL.tokens;
        room.scores[p.id] = 1;
      });
      ms.turn = -1;
      room.addLog("年代排排站開始。最先將 " + ms.goal + " 首歌排入自己時間軸的玩家獲勝");
      bannerOf(room, "年代排排站", "聆聽歌曲，判斷它比你時間軸上的歌早或晚。");
      this.next(room);
    },
    next: function (room) {
      var ms = room.ms;
      ms.turn = (ms.turn + 1) % room.players.length;
      var p = room.players[ms.turn];
      var id = ms.deck.shift();
      if (!id) return finish(room, "歌曲已全部用完");
      var s = songById(room, id);
      ms.cur = { songId: id, active: p.id, clip: clipOf(room, s, 10, 5), options: titleOptions(room, s, 4), place: null, opt: null, steals: {}, passed: {}, out: null };
      ms.ansClip = null;
      ms.step = "place";
      room.qIdx++;
      room.addLog("輪到 " + p.name + "（時間軸 " + ms.lines[p.id].length + " 首）");
      var at = ms.cur.clip ? ms.cur.clip.at : room.now();
      room.setTimer(at - room.now() + TL.place * 1000, "p_place", at);
      room.openGate();
    },
    clipStep: function (room) {
      var ms = room.ms, self = this;
      if (ms.step !== "place" || !ms.cur || !ms.cur.clip) return null;
      return { sid: ms.cur.songId, clip: ms.cur.clip, move: function () {}, swap: function () { ms.turn--; room.qIdx--; self.next(room); } };
    },
    nextSid: function (room) { return room.ms.deck[0] || null; },
    dropSong: function (room, sid) { room.ms.deck = room.ms.deck.filter(function (id) { return id !== sid; }); },
    act: function (room, pid, a, d) {
      var ms = room.ms, cur = ms.cur;
      if (a === "place") {
        if (ms.step !== "place" || cur.active !== pid) fail("目前不是你排歌的階段");
        var slot = Number(d.slot);
        if (!(slot >= 0 && slot <= ms.lines[pid].length)) fail("請選擇一個位置");
        cur.place = slot;
        if (d.opt && cur.options.some(function (o) { return o.id === d.opt; })) cur.opt = d.opt;
        room.addLog(name(room, pid) + " 已排好這首歌");
        var thieves = room.players.filter(function (p) { return p.id !== pid && ms.tokens[p.id] > 0 && p.connected !== false; });
        if (!thieves.length) return this.reveal(room);
        ms.step = "steal";
        return room.setTimer(TL.steal * 1000, "p_steal");
      }
      if (a === "steal" || a === "pass") {
        if (ms.step !== "steal") fail("目前無法搶奪");
        if (pid === cur.active) fail("這是你自己的回合");
        if (cur.steals[pid] != null || cur.passed[pid]) fail("你已做出決定");
        if (a === "steal") {
          if (ms.tokens[pid] < 1) fail("你已沒有代幣");
          var sl = Number(d.slot);
          if (!(sl >= 0 && sl <= ms.lines[cur.active].length)) fail("請選擇一個位置");
          if (sl === cur.place) fail("不能選擇與他相同的位置");
          for (var k in cur.steals) if (cur.steals[k] === sl) fail("這個位置已有玩家搶奪");
          ms.tokens[pid]--;
          cur.steals[pid] = sl;
          room.addLog(name(room, pid) + " 支付 1 枚代幣搶奪");
        } else cur.passed[pid] = true;
        var left = room.players.filter(function (p) { return p.id !== cur.active && p.connected !== false && ms.tokens[p.id] > 0 && cur.steals[p.id] == null && !cur.passed[p.id]; });
        if (!left.length) this.reveal(room);
        return;
      }
      fail("無效的操作");
    },
    okSlots: function (line, year) {
      var ok = [];
      for (var i = 0; i <= line.length; i++) {
        var lo = i > 0 ? line[i - 1].year : -Infinity, hi = i < line.length ? line[i].year : Infinity;
        if (year >= lo && year <= hi) ok.push(i);
      }
      return ok;
    },
    insert: function (line, card) {
      var i = 0;
      while (i < line.length && line[i].year <= card.year) i++;
      line.splice(i, 0, card);
    },
    reveal: function (room) {
      var ms = room.ms, cur = ms.cur, s = songById(room, cur.songId), card = songBrief(s);
      var line = ms.lines[cur.active], ok = this.okSlots(line, card.year);
      var out = { year: card.year, ok: ok, winner: null, by: null, titleOk: cur.opt === s.id };
      if (cur.place != null && ok.indexOf(cur.place) >= 0) { out.winner = cur.active; out.by = "place"; }
      else {
        for (var k in cur.steals) if (ok.indexOf(cur.steals[k]) >= 0) { out.winner = k; out.by = "steal"; break; }
      }
      if (out.winner) { this.insert(ms.lines[out.winner], card); room.scores[out.winner] = ms.lines[out.winner].length; }
      if (out.titleOk) ms.tokens[cur.active] = Math.min(TL.maxTokens, ms.tokens[cur.active] + 1);
      cur.out = out;
      ms.step = "reveal";
      ms.ansClip = clipOf(room, s, 3, 7, 800);
      room.addLog("〈" + s.title + "〉是 " + card.year + " 年的歌，" + (out.winner ? name(room, out.winner) + (out.by === "steal" ? " 搶奪成功" : " 排對位置") : "無人排對位置") + (out.titleOk ? "（猜中歌名，代幣 +1）" : ""));
      room.setTimer((ms.ansClip ? ANS_SEC : TL.reveal) * 1000, "p_next");
      if (out.winner && ms.lines[out.winner].length >= ms.goal) {
        room.clearTimer();
        ms.step = "reveal";
        finish(room, name(room, out.winner) + " 排滿 " + ms.goal + " 首，獲勝");
      }
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_place" && ms.step === "place") { room.addLog(name(room, ms.cur.active) + " 時間到，未排歌"); return this.reveal(room); }
      if (kind === "p_steal" && ms.step === "steal") return this.reveal(room);
      if (kind === "p_next" && ms.step === "reveal") return this.next(room);
    },
    view: function (room, pid) {
      var ms = room.ms, cur = ms.cur || {}, rev = ms.step === "reveal" || room.status === "ended";
      var s = cur.songId ? songById(room, cur.songId) : null;
      return {
        kind: "timeline", step: ms.step, goal: ms.goal, lines: ms.lines, tokens: ms.tokens, ansClip: ms.step === "reveal" ? ms.ansClip || null : null,
        active: cur.active, clip: cur.clip, options: cur.options, place: cur.place,
        myOpt: pid === cur.active ? cur.opt : null,
        steals: cur.steals, passed: Object.keys(cur.passed || {}),
        reveal: rev && s && cur.out ? { title: s.title, artist: s.artist, art: s.art || "", year: cur.out.year, ok: cur.out.ok, winner: cur.out.winner, by: cur.out.by, titleOk: cur.out.titleOk, opt: cur.opt } : null,
        progress: "目標 " + ms.goal + " 首",
      };
    },
  };

  // ═════════ 誰是臥底（文字版）═════════
  var UC_WORDS = [
    "牛奶|豆漿", "包子|饅頭", "水餃|餛飩", "珍珠奶茶|奶蓋綠茶", "火鍋|麻辣燙", "壽司|飯糰", "薯條|洋芋片", "漢堡|三明治", "蛋糕|麵包", "咖啡|奶茶",
    "鳳梨酥|太陽餅", "臭豆腐|豆花", "蚵仔煎|蔥油餅", "滷肉飯|雞肉飯", "牛肉麵|拉麵", "可樂|汽水", "冰淇淋|雪花冰", "巧克力|糖果", "西瓜|哈密瓜", "草莓|櫻桃",
    "眼鏡|隱形眼鏡", "雨傘|雨衣", "枕頭|抱枕", "牙刷|牙線", "洗髮精|沐浴乳", "口紅|唇蜜", "香水|體香膏", "耳機|喇叭", "手錶|手環", "錢包|零錢包",
    "捷運|火車", "公車|客運", "機車|腳踏車", "飛機|直升機", "電梯|手扶梯", "高鐵|台鐵", "計程車|Uber", "郵局|銀行", "便利商店|超市", "夜市|菜市場",
    "醫生|護理師", "老師|教授", "警察|保全", "廚師|麵包師傅", "律師|法官", "歌手|演員", "YouTuber|直播主", "空服員|機長", "外送員|快遞員", "設計師|工程師",
    "貓|老虎", "狗|狼", "兔子|倉鼠", "企鵝|海豹", "蝴蝶|蜜蜂", "蚊子|蒼蠅", "鯊魚|海豚", "熊貓|無尾熊", "鸚鵡|八哥", "烏龜|蝸牛",
    "電影院|KTV", "游泳池|海邊", "健身房|瑜伽教室", "圖書館|書店", "動物園|水族館", "遊樂園|夜店", "醫院|診所", "學校|補習班", "廟|教堂", "溫泉|三溫暖",
    "情人節|七夕", "春節|中秋節", "生日|週年紀念", "婚禮|訂婚", "畢業典禮|開學典禮", "聖誕老人|麋鹿", "紅包|禮金", "煙火|仙女棒", "月餅|湯圓", "粽子|油飯",
    "臉書|IG", "LINE|微信", "Netflix|YouTube", "手機|平板", "鍵盤|滑鼠", "冷氣|電風扇", "冰箱|冰櫃", "微波爐|烤箱", "吹風機|離子夾", "掃地機器人|吸塵器",
    "初戀|暗戀", "前男友|前女友", "閨蜜|好兄弟", "失眠|做惡夢", "打噴嚏|咳嗽", "減肥|健身", "加班|出差", "考試|面試", "相親|聯誼", "旅行|出國",
    "哆啦A夢|皮卡丘", "超人|蝙蝠俠", "白雪公主|灰姑娘", "孫悟空|豬八戒", "米老鼠|唐老鴨", "鋼琴|吉他", "籃球|排球", "羽毛球|網球", "麻將|撲克牌", "跳舞|唱歌",
  ];
  var UC = { describe: 70, vote: 30, guess: 25, reveal: 9 };
  Room.modes.undercover = {
    name: "誰是臥底", minPlayers: 3, needsSongs: false,
    start: function (room) {
      var ms = room.ms;
      ms.total = Math.max(1, Math.min(9, Number(room.settings.questions) || 3));
      ms.game = 0;
      ms.pairs = shuffle(UC_WORDS.slice());
      room.addLog("誰是臥底開始。共 " + ms.total + " 局");
      bannerOf(room, "誰是臥底", "所有玩家拿到相同的詞，只有臥底的詞不同。");
      this.newGame(room);
    },
    newGame: function (room) {
      var ms = room.ms;
      ms.game++;
      room.qIdx = ms.game;
      var pair = (ms.pairs.shift() || pick(UC_WORDS)).split("|");
      if (Math.random() < 0.5) pair.reverse();
      var spy = pick(room.players).id;
      ms.words = { civ: pair[0], spy: pair[1] };
      ms.spy = spy;
      ms.alive = room.players.map(function (p) { return p.id; });
      ms.round = 0;
      ms.history = [];
      ms.out = [];
      ms.result = null;
      room.addLog("第 " + ms.game + " 局：每位玩家查看自己的詞，無人知道誰是臥底");
      this.newRound(room);
    },
    newRound: function (room) {
      var ms = room.ms;
      ms.round++;
      ms.step = "describe";
      ms.desc = {};
      ms.votes = {};
      room.setTimer(UC.describe * 1000, "p_desc");
    },
    wordOf: function (ms, pid) { return pid === ms.spy ? ms.words.spy : ms.words.civ; },
    act: function (room, pid, a, d) {
      var ms = room.ms;
      if (a === "describe") {
        if (ms.step !== "describe") fail("目前不是描述階段");
        if (ms.alive.indexOf(pid) < 0) fail("你已出局");
        var t = cleanText(d.text, 30);
        if (!t) fail("請輸入描述");
        var w = this.wordOf(ms, pid);
        if (norm(t).indexOf(norm(w)) >= 0) fail("描述中不能直接說出你的詞");
        ms.desc[pid] = t;
        var left = ms.alive.filter(function (id) { var p = room.player(id); return p && p.connected !== false && !ms.desc[id]; });
        if (!left.length) this.toVote(room);
        return;
      }
      if (a === "vote") {
        if (ms.step !== "vote") fail("目前不是投票階段");
        if (ms.alive.indexOf(pid) < 0) fail("你已出局");
        if (ms.votes[pid]) fail("你已投過票");
        if (ms.alive.indexOf(d.target) < 0 || d.target === pid) fail("請選擇一位仍在場上的其他玩家");
        ms.votes[pid] = d.target;
        var waiting = ms.alive.filter(function (id) { var p = room.player(id); return p && p.connected !== false && !ms.votes[id]; });
        if (!waiting.length) this.tally(room);
        return;
      }
      if (a === "guess") {
        if (ms.step !== "spyguess" || pid !== ms.spy) fail("目前無法猜測");
        var g = cleanText(d.text, 20);
        if (!g) fail("請輸入你猜的詞");
        ms.spyGuess = g;
        return this.endGame(room, sameWord(g, ms.words.civ) ? "spyguess" : "civ");
      }
      fail("無效的操作");
    },
    toVote: function (room) {
      var ms = room.ms;
      ms.step = "vote";
      ms.history.push({ round: ms.round, desc: ms.desc });
      room.addLog("第 " + ms.round + " 輪描述完畢，開始投票");
      room.setTimer(UC.vote * 1000, "p_vote");
    },
    tally: function (room) {
      var ms = room.ms, count = {};
      for (var k in ms.votes) count[ms.votes[k]] = (count[ms.votes[k]] || 0) + 1;
      var max = 0, top = [];
      for (var id in count) { if (count[id] > max) { max = count[id]; top = [id]; } else if (count[id] === max) top.push(id); }
      ms.history[ms.history.length - 1].votes = ms.votes;
      if (top.length !== 1) {
        room.addLog(max ? "平票，本輪無人出局" : "無人投票，本輪無人出局");
        ms.history[ms.history.length - 1].out = null;
        return this.newRound(room);
      }
      var out = top[0];
      ms.alive = ms.alive.filter(function (x) { return x !== out; });
      ms.out.push(out);
      ms.history[ms.history.length - 1].out = out;
      if (out === ms.spy) {
        room.addLog(name(room, out) + " 被投票出局，他就是臥底。臥底還有一次機會猜測其他玩家的詞");
        ms.step = "spyguess";
        return room.setTimer(UC.guess * 1000, "p_guess");
      }
      room.addLog(name(room, out) + " 被投票出局，他不是臥底");
      if (ms.alive.length <= 2) return this.endGame(room, "spy");
      this.newRound(room);
    },
    endGame: function (room, result) {
      var ms = room.ms;
      ms.result = result;
      ms.step = "reveal";
      if (result === "civ") {
        room.players.forEach(function (p) { if (p.id !== ms.spy) addScore(room, p.id, 2); });
        room.addLog("好人獲勝。臥底是 " + name(room, ms.spy) + "（其他玩家的詞：" + ms.words.civ + "，臥底的詞：" + ms.words.spy + "）");
      } else if (result === "spyguess") {
        addScore(room, ms.spy, 3);
        room.addLog("臥底 " + name(room, ms.spy) + " 猜中了「" + ms.words.civ + "」，翻盤獲勝");
      } else {
        addScore(room, ms.spy, 4);
        room.addLog("臥底 " + name(room, ms.spy) + " 留到最後，臥底獲勝（其他玩家的詞：" + ms.words.civ + "，臥底的詞：" + ms.words.spy + "）");
      }
      if (ms.game >= ms.total) { room.clearTimer(); return finish(room, "全部 " + ms.total + " 局結束"); }
      room.setTimer(UC.reveal * 1000, "p_next");
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_desc" && ms.step === "describe") {
        ms.alive.forEach(function (id) { if (!ms.desc[id]) ms.desc[id] = "（沒有描述）"; });
        return this.toVote(room);
      }
      if (kind === "p_vote" && ms.step === "vote") return this.tally(room);
      if (kind === "p_guess" && ms.step === "spyguess") return this.endGame(room, "civ");
      if (kind === "p_next" && ms.step === "reveal") return this.newGame(room);
    },
    view: function (room, pid) {
      var ms = room.ms, over = ms.step === "reveal" || room.status === "ended";
      var showCur = ms.step === "vote" || ms.step === "spyguess" || over;
      return {
        kind: "undercover", step: ms.step, game: ms.game, total: ms.total, round: ms.round,
        myWord: this.wordOf(ms, pid), alive: ms.alive, out: ms.out,
        submitted: Object.keys(ms.desc || {}), myDesc: (ms.desc || {})[pid] || null,
        history: ms.history.map(function (h) {
          var cur = h.round === ms.round && ms.step === "describe";
          return { round: h.round, desc: cur ? null : h.desc, out: h.out === undefined ? null : h.out };
        }),
        curDesc: showCur ? ms.desc : null,
        voted: Object.keys(ms.votes || {}), myVote: (ms.votes || {})[pid] || null,
        iAmSpyOut: ms.step === "spyguess" && pid === ms.spy,
        result: over ? { result: ms.result, spy: ms.spy, civ: ms.words.civ, spyWord: ms.words.spy, guess: ms.spyGuess || null } : null,
        progress: "第 " + ms.game + " / " + ms.total + " 局",
      };
    },
  };

  // ═════════ 一字提示（參考 Just One，合作）═════════
  var JO_WORDS = ("蘋果 香蕉 西瓜 鳳梨 芒果 葡萄 草莓 檸檬 番茄 玉米 馬鈴薯 地瓜 南瓜 高麗菜 洋蔥 大蒜 辣椒 雞蛋 豆腐 牛排 " +
    "披薩 漢堡 壽司 拉麵 火鍋 便當 餃子 包子 粽子 月餅 湯圓 蛋糕 餅乾 巧克力 冰淇淋 布丁 爆米花 咖啡 奶茶 啤酒 " +
    "紅酒 可樂 果汁 牛奶 麵包 吐司 起司 奶油 蜂蜜 醬油 太陽 月亮 星星 彩虹 颱風 地震 下雨 下雪 閃電 雲 " +
    "海洋 沙灘 森林 沙漠 火山 瀑布 河流 島嶼 山頂 洞穴 城堡 金字塔 長城 鐵塔 摩天輪 雲霄飛車 旋轉木馬 動物園 博物館 圖書館 " +
    "醫院 學校 機場 車站 公園 廁所 廚房 臥室 浴室 陽台 電梯 樓梯 窗戶 鏡子 沙發 床 枕頭 棉被 時鐘 鬧鐘 " +
    "手機 電腦 電視 冰箱 冷氣 電風扇 吹風機 洗衣機 微波爐 相機 耳機 鍵盤 滑鼠 充電器 電池 燈泡 遙控器 雨傘 眼鏡 帽子 " +
    "手套 圍巾 襪子 拖鞋 高跟鞋 領帶 項鍊 戒指 手錶 口罩 背包 錢包 鑰匙 剪刀 膠帶 鉛筆 橡皮擦 尺 書包 課本 " +
    "黑板 考試 作業 畢業 生日 婚禮 聖誕節 過年 情人節 萬聖節 中秋節 端午節 煙火 紅包 禮物 氣球 蠟燭 派對 演唱會 電影 " +
    "籃球 足球 棒球 羽毛球 游泳 跑步 瑜伽 爬山 露營 釣魚 滑雪 衝浪 騎車 跳舞 唱歌 畫畫 拍照 旅行 購物 睡覺 " +
    "做夢 打噴嚏 哭 笑 生氣 害羞 吃醋 失戀 告白 約會 結婚 離婚 懷孕 嬰兒 阿嬤 老師 醫生 警察 消防員 廚師 " +
    "司機 歌手 演員 魔術師 小丑 海盜 忍者 公主 國王 皇后 天使 惡魔 鬼 外星人 機器人 殭屍 吸血鬼 超人 恐龍 龍 " +
    "貓 狗 兔子 老鼠 老虎 獅子 大象 長頸鹿 猴子 熊貓 企鵝 海豚 鯊魚 章魚 螃蟹 烏龜 青蛙 蛇 蝴蝶 蜜蜂 " +
    "蚊子 蟑螂 螞蟻 蜘蛛 雞 鴨 豬 牛 羊 馬 鸚鵡 貓頭鷹 孔雀 天鵝 鴿子 玫瑰 向日葵 櫻花 仙人掌 樹葉 " +
    "飛機 火車 捷運 公車 計程車 機車 腳踏車 輪船 潛水艇 火箭 救護車 消防車 紅綠燈 斑馬線 高速公路 加油站 停車場 便利商店 夜市 百貨公司 " +
    "銀行 郵局 警察局 寺廟 教堂 KTV 網咖 健身房 游泳池 溫泉 手機遊戲 撲克牌 麻將 骰子 拼圖 樂高 娃娃 泰迪熊 風箏 溜滑梯 " +
    "哆啦A夢 皮卡丘 米老鼠 Hello Kitty 蜘蛛人 鋼鐵人 灰姑娘 白雪公主 小美人魚 孫悟空 鋼琴 吉他 小提琴 鼓 喇叭 麥克風 錄音 音樂 節奏 旋律").split(" ").filter(Boolean);
  var JO = { clue: 75, check: 20, guess: 50, reveal: 8 };
  Room.modes.justone = {
    name: "一字提示", minPlayers: 3, needsSongs: false,
    start: function (room) {
      var ms = room.ms;
      ms.total = Math.max(3, Math.min(20, Number(room.settings.questions) || 13));
      ms.deck = shuffle(JO_WORDS.slice()).slice(0, ms.total);
      ms.score = 0;
      ms.done = 0;
      ms.turn = -1;
      ms.log = [];
      room.addLog("一字提示開始。所有玩家同一隊，共 " + ms.total + " 張卡");
      bannerOf(room, "一字提示", "每位玩家寫下一個提示讓猜題者猜詞，與他人重複的提示會被抵消。");
      this.next(room);
    },
    perGiver: function (room) { return room.players.length <= 4 ? 2 : 1; },
    next: function (room) {
      var ms = room.ms;
      if (!ms.deck.length) return this.end(room);
      ms.turn = (ms.turn + 1) % room.players.length;
      ms.guesser = room.players[ms.turn].id;
      ms.word = ms.deck.shift();
      ms.clues = {};
      ms.cancel = {};
      ms.confirmed = {};
      ms.guess = null;
      ms.outcome = null;
      ms.fixed = false;
      ms.step = "clue";
      room.qIdx = ms.done + 1;
      room.addLog("輪到 " + name(room, ms.guesser) + " 猜");
      room.setTimer(JO.clue * 1000, "p_clue");
    },
    givers: function (room) { var ms = room.ms; return room.players.filter(function (p) { return p.id !== ms.guesser; }); },
    autoCancel: function (room) {
      var ms = room.ms, all = [], cancel = {};
      for (var pid in ms.clues) ms.clues[pid].forEach(function (c, i) { all.push({ key: pid + ":" + i, w: c }); });
      all.forEach(function (x) {
        if (shareChar(x.w, ms.word) || shareChar(ms.word, x.w)) cancel[x.key] = "和答案有相同的字";
        var dup = all.filter(function (y) { return y.key !== x.key && sameWord(y.w, x.w); });
        if (dup.length) cancel[x.key] = "與他人重複";
      });
      ms.cancel = cancel;
    },
    act: function (room, pid, a, d) {
      var ms = room.ms, self = this, isGiver = pid !== ms.guesser;
      if (a === "clue") {
        if (ms.step !== "clue" || !isGiver) fail("目前不是你寫提示的階段");
        var n = this.perGiver(room), list = [];
        for (var i = 0; i < n; i++) {
          var c = cleanText(d["c" + i], 10).replace(/\s/g, "");
          if (!c) fail(n > 1 ? "請寫滿 " + n + " 個提示" : "請寫一個提示");
          list.push(c);
        }
        if (n > 1 && sameWord(list[0], list[1])) fail("你的兩個提示不能相同");
        ms.clues[pid] = list;
        var left = this.givers(room).filter(function (p) { return p.connected !== false && !ms.clues[p.id]; });
        if (!left.length) this.toCheck(room);
        return;
      }
      if (a === "toggle") {
        if (ms.step !== "check" || !isGiver) fail("目前無法調整");
        var key = String(d.key || "");
        if (!/^[^:]+:\d$/.test(key) || !ms.clues[key.split(":")[0]]) fail("沒有這個提示");
        if (ms.cancel[key]) delete ms.cancel[key]; else ms.cancel[key] = "經判定不計入";
        return;
      }
      if (a === "ready") {
        if (ms.step !== "check" || !isGiver) fail("目前無法確認");
        ms.confirmed[pid] = true;
        var notYet = this.givers(room).filter(function (p) { return p.connected !== false && !ms.confirmed[p.id]; });
        if (!notYet.length) this.toGuess(room);
        return;
      }
      if (a === "guess" || a === "skip") {
        if (ms.step !== "guess" || pid !== ms.guesser) fail("目前不是你猜題的階段");
        if (a === "skip") return this.resolve(room, "skip", null);
        var g = cleanText(d.text, 20);
        if (!g) fail("請輸入答案");
        return this.resolve(room, sameWord(g, ms.word) ? "right" : "wrong", g);
      }
      if (a === "fix") {
        if (ms.step !== "reveal" || !isGiver || ms.outcome !== "wrong" || ms.fixed) fail("目前無法改判");
        ms.fixed = true;
        ms.outcome = "right";
        ms.score++;
        if (ms.lostNext) { ms.deck.unshift(ms.lostNext); ms.lostNext = null; ms.done--; }
        room.addLog(name(room, pid) + " 判定此答案正確");
        return;
      }
      fail("無效的操作");
    },
    toCheck: function (room) {
      var ms = room.ms;
      this.givers(room).forEach(function (p) { if (!ms.clues[p.id]) ms.clues[p.id] = []; });
      this.autoCancel(room);
      ms.step = "check";
      room.setTimer(JO.check * 1000, "p_check");
    },
    toGuess: function (room) {
      var ms = room.ms;
      ms.step = "guess";
      room.setTimer(JO.guess * 1000, "p_guessj");
    },
    resolve: function (room, outcome, g) {
      var ms = room.ms;
      ms.outcome = outcome;
      ms.guess = g;
      ms.lostNext = null;
      ms.done++;
      if (outcome === "right") { ms.score++; room.addLog(name(room, ms.guesser) + " 猜對了「" + ms.word + "」！"); }
      else if (outcome === "skip") room.addLog(name(room, ms.guesser) + " 選擇跳過，答案是「" + ms.word + "」");
      else {
        room.addLog(name(room, ms.guesser) + " 猜「" + g + "」，答案是「" + ms.word + "」，須多棄置 1 張卡");
        if (ms.deck.length) { ms.lostNext = ms.deck.shift(); ms.done++; }
      }
      ms.log.push({ word: ms.word, guesser: ms.guesser, outcome: outcome });
      ms.step = "reveal";
      room.setTimer(JO.reveal * 1000, "p_next");
    },
    end: function (room) {
      var ms = room.ms;
      room.players.forEach(function (p) { room.scores[p.id] = ms.score; });
      finish(room, "遊戲結束，所有玩家共猜對 " + ms.score + " / " + ms.total + " 張");
      room.winnerId = null;
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_clue" && ms.step === "clue") return this.toCheck(room);
      if (kind === "p_check" && ms.step === "check") return this.toGuess(room);
      if (kind === "p_guessj" && ms.step === "guess") return this.resolve(room, "skip", null);
      if (kind === "p_next" && ms.step === "reveal") {
        if (ms.outcome !== "right" || !ms.fixed) { /* 保留原本的結果 */ }
        return this.next(room);
      }
    },
    view: function (room, pid) {
      var ms = room.ms, isGuesser = pid === ms.guesser, over = ms.step === "reveal" || room.status === "ended";
      var clues = null;
      if (ms.step === "check" && !isGuesser || ms.step === "guess" || over) {
        clues = [];
        for (var p in ms.clues) ms.clues[p].forEach(function (c, i) {
          var key = p + ":" + i, off = ms.cancel[key];
          if (isGuesser && !over && off) return; // 被抵消的提示猜的人看不到
          clues.push({ key: key, by: p, word: c, off: off || null });
        });
      }
      return {
        kind: "justone", step: ms.step, guesser: ms.guesser, total: ms.total, done: ms.done, score: ms.score,
        word: isGuesser && !over ? null : ms.word, perGiver: this.perGiver(room),
        submitted: Object.keys(ms.clues || {}).filter(function (k) { return ms.clues[k].length; }),
        mine: (ms.clues || {})[pid] || null, clues: clues, confirmed: Object.keys(ms.confirmed || {}),
        hiddenCount: isGuesser && ms.step === "guess" ? Object.keys(ms.cancel).length : null,
        guess: over ? ms.guess : null, outcome: over ? ms.outcome : null, fixed: ms.fixed,
        progress: "第 " + Math.min(ms.total, ms.done + (over ? 0 : 1)) + " / " + ms.total + " 張・答對 " + ms.score,
      };
    },
  };

  // ═════════ 哼唱猜歌（參考 Humdinger）═════════
  var HUM = { prep: 30, hum: 45, reveal: 12 };
  // 隨機注音：整首旋律只能用這個音唱（括號是同音的字，方便看）
  var HUM_SYL = [["ㄌㄚ", "啦"], ["ㄇㄧㄠ", "喵"], ["ㄉㄨ", "嘟"], ["ㄅㄛ", "啵"], ["ㄆㄚ", "啪"], ["ㄏㄚ", "哈"], ["ㄍㄨㄚ", "呱"],
    ["ㄋㄧㄡ", "妞"], ["ㄇㄚ", "媽"], ["ㄉㄚ", "噠"], ["ㄨㄤ", "汪"], ["ㄅㄧ", "逼"], ["ㄉㄧ", "滴"], ["ㄌㄨ", "嚕"], ["ㄉㄨㄥ", "咚"],
    ["ㄑㄧㄚ", "恰"], ["ㄌㄧ", "哩"], ["ㄒㄧ", "嘻"], ["ㄏㄟ", "嘿"], ["ㄧㄚ", "呀"], ["ㄨㄚ", "哇"], ["ㄆㄨ", "噗"], ["ㄍㄨ", "咕"],
    ["ㄐㄧ", "嘰"], ["ㄓ", "吱"], ["ㄇㄧㄝ", "咩"], ["ㄆㄤ", "乓"], ["ㄅㄨ", "不"], ["ㄋㄚ", "那"], ["ㄏㄡ", "吼"]];
  Room.modes.hum = {
    name: "哼唱猜歌", minPlayers: 2, needsSongs: true,
    start: function (room) {
      var ms = room.ms;
      var per = Math.max(1, Math.min(4, Number(room.settings.questions) || 2));
      ms.total = per * room.players.length;
      ms.turn = -1;
      ms.done = 0;
      ms.used = {};
      shuffle(room.players);
      room.players.forEach(function (p, i) { p.seat = i; });
      ms.zhuyin = room.settings.humStyle === "zhuyin";
      room.addLog("哼唱猜歌開始。每人哼唱 " + per + " 次，" + (ms.zhuyin ? "每次抽取 1 個注音，整首歌只能用該音演唱" : "只能哼唱，不能唱出歌詞"));
      bannerOf(room, "哼唱猜歌", ms.zhuyin ? "輪到的玩家以抽到的注音唱出旋律，其他玩家猜歌。" : "輪到的玩家哼唱，其他玩家從選項中猜歌。");
      this.next(room);
    },
    next: function (room) {
      var ms = room.ms;
      if (ms.done >= ms.total) return finish(room, "所有玩家已哼唱完畢");
      ms.turn = (ms.turn + 1) % room.players.length;
      ms.hummer = room.players[ms.turn].id;
      var pool = room.songs.filter(function (s) { return !ms.used[s.id] && Number(s.difficulty) <= 2; });
      if (!pool.length) pool = room.songs.filter(function (s) { return !ms.used[s.id]; });
      if (!pool.length) return finish(room, "歌曲已全部用完");
      var song = pick(pool);
      ms.used[song.id] = 1;
      ms.songId = song.id;
      ms.options = titleOptions(room, song, 4);
      ms.answers = {};
      ms.clip = null;
      ms.syl = ms.zhuyin ? pick(HUM_SYL) : null;
      ms.step = "prep";
      ms.done++;
      room.qIdx = ms.done;
      room.addLog("輪到 " + name(room, ms.hummer) + (ms.syl ? " 用「" + ms.syl[0] + "」唱" : " 哼歌") + "，先私下試聽原曲");
      room.setTimer(HUM.prep * 1000, "p_prep");
    },
    startHum: function (room) {
      var ms = room.ms;
      ms.step = "hum";
      ms.openAt = room.now() + 1500;
      room.setTimer(1500 + HUM.hum * 1000, "p_hum", ms.openAt);
    },
    act: function (room, pid, a, d) {
      var ms = room.ms;
      if (a === "go") {
        if (ms.step !== "prep" || pid !== ms.hummer) fail("目前無法開始");
        return this.startHum(room);
      }
      if (a === "answer") {
        if (ms.step !== "hum") fail("目前無法作答");
        if (pid === ms.hummer) fail("哼的人不能作答");
        if (ms.answers[pid]) fail("每題只能選擇一次");
        if (!ms.options.some(function (o) { return o.id === d.optId; })) fail("沒有這個選項");
        ms.answers[pid] = { opt: d.optId, t: Math.max(0, room.now() - ms.openAt) };
        var left = room.players.filter(function (p) { return p.id !== ms.hummer && p.connected !== false && !ms.answers[p.id]; });
        if (!left.length) this.reveal(room);
        return;
      }
      if (a === "giveup") {
        if (ms.step !== "hum" || pid !== ms.hummer) fail("目前無法放棄");
        return this.reveal(room);
      }
      fail("無效的操作");
    },
    reveal: function (room) {
      var ms = room.ms, s = songById(room, ms.songId), right = 0, results = [];
      for (var pid in ms.answers) {
        var a = ms.answers[pid], ok = a.opt === s.id, pts = 0;
        if (ok) { pts = Math.round(300 + 700 * Math.max(0, 1 - a.t / (HUM.hum * 1000))); addScore(room, pid, pts); right++; }
        results.push({ pid: pid, opt: a.opt, ok: ok, pts: pts, sec: Math.round(a.t / 100) / 10 });
      }
      var hp = right * 300;
      if (hp) addScore(room, ms.hummer, hp);
      ms.results = results;
      ms.hummerPts = hp;
      ms.step = "reveal";
      ms.clip = clipOf(room, s, 8, 2, 1200);
      room.addLog("答案是〈" + s.title + "〉，" + right + " 人猜對" + (hp ? "，" + name(room, ms.hummer) + " 得 " + hp + " 分" : ""));
      room.setTimer(HUM.reveal * 1000, "p_next");
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_prep" && ms.step === "prep") return this.startHum(room);
      if (kind === "p_hum" && ms.step === "hum") return this.reveal(room);
      if (kind === "p_next" && ms.step === "reveal") return this.next(room);
    },
    view: function (room, pid) {
      var ms = room.ms, s = songById(room, ms.songId) || {}, me = pid === ms.hummer, rev = ms.step === "reveal" || room.status === "ended";
      return {
        kind: "hum", step: ms.step, hummer: ms.hummer, done: ms.done, total: ms.total,
        song: me || rev ? { title: s.title, artist: s.artist, art: s.art || "", id: s.id } : null,
        preview: me && (ms.step === "prep" || ms.step === "hum") && s.preview ? { url: s.preview, from: Math.max(0, (Number(s.stopAt) || 15) - 12), to: Math.min(29.5, (Number(s.stopAt) || 15) + 6) } : null,
        syl: ms.syl ? { zy: ms.syl[0], ch: ms.syl[1] } : null,
        clip: ms.step === "reveal" ? ms.clip : null,
        options: me && !rev ? null : ms.options, openAt: ms.openAt || null,
        answered: Object.keys(ms.answers || {}), mine: (ms.answers || {})[pid] ? ms.answers[pid].opt : null,
        reveal: rev ? { correctId: s.id, results: ms.results || [], hummerPts: ms.hummerPts || 0 } : null,
        progress: "第 " + ms.done + " / " + ms.total + " 題",
      };
    },
  };

  // ═════════ 關鍵字接唱（參考 Spontuneous）═════════
  // 關鍵字清單和歌詞索引共用（src/kwbuild.js）
  var KW_WORDS = (typeof MKKwBuild !== "undefined" ? MKKwBuild : require("./kwbuild.js")).WORDS.slice();
  var KW = { grab: 15, regrab: 10, sing: 30, check: 10, vote: 12, reveal: 5 };
  Room.modes.keyword = {
    name: "關鍵字接唱", minPlayers: 1, needsSongs: false,
    start: function (room) {
      var ms = room.ms;
      ms.total = Math.max(3, Math.min(30, Number(room.settings.questions) || 10));
      ms.deck = shuffle(KW_WORDS.slice());
      ms.done = 0;
      room.addLog("關鍵字接唱開始。看到關鍵字時，搶先唱出含有這個字的歌");
      bannerOf(room, "關鍵字接唱", "搶到後直接演唱，系統會辨識你唱的是哪首歌。");
      this.next(room);
    },
    next: function (room) {
      var ms = room.ms;
      if (ms.done >= ms.total) return finish(room, "全部 " + ms.total + " 題結束");
      ms.done++;
      room.qIdx = ms.done;
      ms.word = ms.deck.shift() || pick(KW_WORDS);
      ms.tried = [];
      ms.singer = null;
      ms.sung = null;
      ms.votes = {};
      ms.winner = null;
      ms.song = null;
      ms.note = "";
      ms.check = null;
      ms.step = "grab";
      room.setTimer(KW.grab * 1000, "p_grab");
    },
    act: function (room, pid, a, d) {
      var ms = room.ms;
      if (a === "grab") {
        if (ms.step !== "grab") fail("已有玩家搶到");
        if (ms.tried.indexOf(pid) >= 0) fail("本題你已唱過");
        ms.singer = pid;
        ms.step = "sing";
        ms.sung = null;
        ms.song = null;
        ms.note = "";
        room.addLog(name(room, pid) + " 搶到演唱權");
        return room.setTimer(KW.sing * 1000, "p_sing");
      }
      if (a === "sung") {
        if (ms.step !== "sing" || pid !== ms.singer) fail("目前不是你演唱");
        var tr = d.stt && typeof d.transcript === "string" ? d.transcript.slice(0, 200) : null, title = cleanText(d.title, 30);
        ms.sung = { transcript: tr, title: title };
        if (tr == null) return this.toVote(room, "系統無法聽寫，請所有玩家判定", true);
        if (!kwSang(tr, ms.word, title ? [title] : [])) return this.toVote(room, "系統未聽到「" + ms.word + "」，或演唱的字數太少", false);
        kwNewCheck(ms, title, tr);
        ms.step = "check";
        return room.setTimer(KW.check * 1000, "p_check");
      }
      if (a === "vote") {
        if (ms.step !== "vote") fail("目前不是投票階段");
        if (pid === ms.singer) fail("演唱者無須投票");
        if (pid in ms.votes) fail("你已投過票");
        ms.votes[pid] = !!d.ok;
        var left = room.players.filter(function (p) { return p.id !== ms.singer && p.connected !== false && !(p.id in ms.votes); });
        if (!left.length) this.tally(room);
        return;
      }
      if (a === "giveup") {
        if (ms.step !== "sing" || pid !== ms.singer) fail("目前無法放棄");
        return this.result(room, false, "giveup");
      }
      fail("無效的操作");
    },
    // 房主查完歌詞後交回結果
    checked: function (room, id, res) {
      var ms = room.ms;
      if (ms.step !== "check" || !ms.check || ms.check.id !== id) return;
      var j = kwJudge(res, ms.check.title, ms.word);
      ms.check = null;
      if (j.song) ms.song = j.song;
      if (j.pass) return this.result(room, true, "auto");
      this.toVote(room, j.note, j.soft);
    },
    // soft：系統沒辦法判斷（不是判定唱錯）；只有一個人玩時就算過關
    toVote: function (room, note, soft) {
      var ms = room.ms;
      ms.note = note || "";
      var voters = room.players.filter(function (p) { return p.id !== ms.singer && p.connected !== false; });
      if (!voters.length) return this.result(room, !!soft, "solo");
      ms.step = "vote";
      ms.votes = {};
      room.setTimer(KW.vote * 1000, "p_vote");
    },
    tally: function (room) {
      var ms = room.ms, yes = 0, no = 0;
      for (var k in ms.votes) ms.votes[k] ? yes++ : no++;
      this.result(room, yes >= no && yes > 0, "vote");
    },
    result: function (room, ok, by) {
      var ms = room.ms;
      if (ok) {
        addScore(room, ms.singer, 100);
        ms.winner = ms.singer;
        ms.by = by;
        ms.step = "reveal";
        room.addLog(name(room, ms.singer) + " 唱出含有「" + ms.word + "」的歌" + songLine(ms.song || (ms.sung && ms.sung.title ? { title: ms.sung.title } : null)) + "！+100" + (by === "auto" ? "（系統比對歌詞通過）" : by === "vote" ? "（玩家投票通過）" : ""));
        return room.setTimer(KW.reveal * 1000, "p_next");
      }
      room.addLog(name(room, ms.singer) + (by === "giveup" ? " 放棄" : " 未過關"));
      ms.tried.push(ms.singer);
      ms.singer = null;
      var left = room.players.filter(function (p) { return p.connected !== false && ms.tried.indexOf(p.id) < 0; });
      if (!left.length) { ms.step = "reveal"; ms.winner = null; room.addLog("本題無人唱出"); return room.setTimer(KW.reveal * 1000, "p_next"); }
      ms.step = "grab";
      room.setTimer(KW.regrab * 1000, "p_grab");
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_grab" && ms.step === "grab") { ms.step = "reveal"; ms.winner = null; room.addLog("「" + ms.word + "」無人搶唱"); return room.setTimer(KW.reveal * 1000, "p_next"); }
      if (kind === "p_sing" && ms.step === "sing") { ms.sung = ms.sung || { transcript: null, title: "" }; return this.toVote(room, "時間到，請所有玩家判定", true); }
      if (kind === "p_check" && ms.step === "check") { ms.check = null; return this.toVote(room, "歌詞查詢逾時，請所有玩家判定", true); }
      if (kind === "p_vote" && ms.step === "vote") return this.tally(room);
      if (kind === "p_next" && ms.step === "reveal") return this.next(room);
    },
    view: function (room, pid) {
      var ms = room.ms;
      return {
        kind: "keyword", step: ms.step, word: ms.word, done: ms.done, total: ms.total, singer: ms.singer, tried: ms.tried,
        transcript: ms.sung ? ms.sung.transcript : null, title: ms.sung ? ms.sung.title || "" : "",
        song: ms.song || null, note: ms.note || "", checking: ms.step === "check" && ms.check ? ms.check.title : null,
        voted: Object.keys(ms.votes || {}), myVote: pid in (ms.votes || {}) ? ms.votes[pid] : null,
        winner: ms.winner,
        progress: "第 " + ms.done + " / " + ms.total + " 題",
      };
    },
  };


  // ═════════ 畫圖題庫 ═════════
  var DRAW_EXTRA = ("跳繩 溜冰 刷牙 洗澡 打哈欠 打電動 自拍 放風箏 堆雪人 吹泡泡 盪鞦韆 搭帳篷 烤肉 包水餃 吃麵 喝珍奶 " +
    "滑手機 開車 搭捷運 排隊 迷路 打瞌睡 打掃 晾衣服 澆花 遛狗 餵貓 釣蝦 夾娃娃 抽籤 拜拜 放鞭炮 舞獅 划龍舟 賞月 " +
    "珍珠奶茶 臭豆腐 鹽酥雞 蚵仔煎 刈包 滷肉飯 小籠包 芒果冰 豆花 雞排 茶葉蛋 地瓜球 " +
    "台北101 夜市攤位 廟口 機車騎士 安全帽 便當盒 保溫杯 吸管 衛生紙 牙膏 梳子 指甲剪 電鍋 熱水瓶 " +
    "望遠鏡 顯微鏡 放大鏡 指南針 地圖 寶藏 金幣 王冠 魔杖 掃把 南瓜燈 雪花 冰塊 溫度計 體重計 " +
    "長頸鹿 河馬 袋鼠 樹懶 刺蝟 松鼠 海星 水母 獨角獸 美人魚 雪人 稻草人 外送員 交通警察 太空人").split(" ").filter(Boolean);
  function drawPool(room) {
    var seen = {}, out = [];
    JO_WORDS.concat(DRAW_EXTRA).forEach(function (w) { if (!seen[w]) { seen[w] = 1; out.push({ word: w, alts: [] }); } });
    return out;
  }
  function songPool(room) {
    var list = room.songs.filter(function (s) { return Array.from(norm(s.title)).length <= 8; });
    var easy = list.filter(function (s) { return Number(s.difficulty) === 1 && (s.cat === "zh" || s.cat === "tw" || !s.cat); });
    return (easy.length >= 20 ? easy : list).map(function (s) { return { word: s.title, alts: s.alts || [], artist: s.artist, id: s.id }; });
  }
  function pickWords(room, ms, n) {
    var pool = ms.pool.filter(function (x) { return !ms.used[x.word]; });
    if (pool.length < n) { ms.used = {}; pool = ms.pool.slice(); }
    var out = shuffle(pool).slice(0, n);
    out.forEach(function (x) { ms.used[x.word] = 1; });
    return out;
  }
  function matchWord(t, item) { return [item.word].concat(item.alts || []).some(function (w) { return sameWord(t, w); }); }
  function closeTo(t, word) {
    var a = Array.from(norm(t)), b = Array.from(norm(word));
    if (a.length < 2 || !b.length) return false;
    return E.lcsLen(a, b) / Math.max(a.length, b.length) >= 0.6;
  }
  function canvasKey(prefix) { return prefix + Math.random().toString(36).slice(2, 8); }
  function drawNeedsSongs(room) { return (room.settings && room.settings.drawSource) === "songs"; }
  // 額外的計時（例如提示字），不影響主要倒數；交接後不會重新排程，沒關係

  // ═════════ 你畫我猜 ═════════
  var DR = { choose: 15, draw: 80, reveal: 6 };
  Room.modes.draw = {
    name: "你畫我猜", minPlayers: 2, needsSongs: drawNeedsSongs,
    start: function (room) {
      var ms = room.ms;
      var per = Math.max(1, Math.min(4, Number(room.settings.questions) || 2));
      ms.total = per * room.players.length;
      ms.done = 0;
      ms.turn = -1;
      ms.used = {};
      ms.gc = [];
      ms.songs = drawNeedsSongs(room);
      ms.pool = ms.songs ? songPool(room) : drawPool(room);
      if (ms.pool.length < 6) fail("歌名太少，請在房間設定中多選一些主題或歌手");
      shuffle(room.players);
      room.players.forEach(function (p, i) { p.seat = i; });
      room.addLog("你畫我猜開始。每人畫 " + per + " 次" + (ms.songs ? "，題目為歌名" : ""));
      bannerOf(room, "你畫我猜", ms.songs ? "將歌名畫出來，不能寫字。" : "畫出題目，不能寫字。");
      this.next(room);
    },
    next: function (room) {
      var ms = room.ms;
      if (ms.canvas) ms.gc.push(ms.canvas);
      ms.ansClip = null;
      if (ms.done >= ms.total) return finish(room, "所有玩家已畫完");
      ms.turn = (ms.turn + 1) % room.players.length;
      ms.drawer = room.players[ms.turn].id;
      ms.done++;
      room.qIdx = ms.done;
      ms.options = pickWords(room, ms, 3);
      ms.item = null;
      ms.canvas = null;
      ms.solved = {};
      ms.feed = [];
      ms.close = {};
      ms.hint = 0;
      ms.reveal = [];
      ms.step = "choose";
      room.addLog("輪到 " + name(room, ms.drawer) + " 畫");
      room.setTimer(DR.choose * 1000, "p_choose");
    },
    begin: function (room, i) {
      var ms = room.ms;
      ms.item = ms.options[i] || ms.options[0];
      ms.canvas = canvasKey("d");
      ms.step = "draw";
      ms.drawStart = room.now();
      var chars = Array.from(ms.item.word).map(function (c, k) { return /[\s\-_.,，。！!？?、'’"()（）·・~～]/.test(c) ? -1 : k; }).filter(function (k) { return k >= 0; });
      ms.reveal = [];
      var order = shuffle(chars);
      ms.hintOrder = order;
      room.setTimer(DR.draw * 1000, "p_draw");
      [0.45, 0.75].forEach(function (f, lvl) { room.later(DR.draw * 1000 * f, "hint", { n: ms.done, lvl: lvl }); });
    },
    later: function (room, kind, d) {
      var ms = room.ms, order = ms.hintOrder || [], lvl = d.lvl;
      if (kind !== "hint" || ms.done !== d.n || ms.step !== "draw") return;
      var maxReveal = order.length <= 1 ? 0 : order.length === 2 ? lvl : lvl + 1;
      ms.reveal = order.slice(0, Math.min(maxReveal, order.length - 1));
      ms.hint = lvl + 1;
    },
    act: function (room, pid, a, d) {
      var ms = room.ms;
      if (a === "pick") {
        if (ms.step !== "choose" || pid !== ms.drawer) fail("目前不是你選題目的階段");
        return this.begin(room, Number(d.i) || 0);
      }
      if (a === "guess") {
        if (ms.step !== "draw") fail("目前無法猜題");
        if (pid === ms.drawer) fail("畫圖者不能猜題");
        if (ms.solved[pid]) fail("你已猜對");
        var t = cleanText(d.text, 20);
        if (!t) fail("請輸入答案");
        if (matchWord(t, ms.item)) {
          var left = Math.max(0, ms.drawStart + DR.draw * 1000 - room.now());
          var pts = Math.max(50, Math.round(50 + 250 * left / (DR.draw * 1000)));
          ms.solved[pid] = pts;
          addScore(room, pid, pts);
          addScore(room, ms.drawer, 100);
          ms.feed.push({ pid: pid, ok: true });
          room.addLog(name(room, pid) + " 猜對了 +" + pts);
          var waiting = room.players.filter(function (p) { return p.id !== ms.drawer && p.connected !== false && !ms.solved[p.id]; });
          if (!waiting.length) this.finishTurn(room);
          return;
        }
        var near = closeTo(t, ms.item.word);
        if (near) ms.close[pid] = t;
        ms.feed.push({ pid: pid, text: t, near: near });
        if (ms.feed.length > 40) ms.feed.shift();
        return;
      }
      if (a === "skipdraw") {
        if (ms.step !== "draw" || pid !== ms.drawer) fail("目前無法放棄");
        return this.finishTurn(room);
      }
      fail("無效的操作");
    },
    finishTurn: function (room) {
      var ms = room.ms;
      ms.step = "reveal";
      var n = Object.keys(ms.solved).length;
      var song = ms.item && ms.item.id ? songById(room, ms.item.id) : null;
      ms.ansClip = song ? clipOf(room, song, 7, 3, 800) : null;
      room.addLog("答案是「" + ms.item.word + "」，" + n + " 人猜對");
      room.setTimer((ms.ansClip ? ANS_SEC : DR.reveal) * 1000, "p_next");
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_choose" && ms.step === "choose") return this.begin(room, 0);
      if (kind === "p_draw" && ms.step === "draw") return this.finishTurn(room);
      if (kind === "p_next" && ms.step === "reveal") return this.next(room);
    },
    view: function (room, pid) {
      var ms = room.ms, drawer = pid === ms.drawer, rev = ms.step === "reveal" || room.status === "ended";
      var word = ms.item ? ms.item.word : "";
      var pattern = ms.item ? Array.from(word).map(function (c, k) { return /[\s\-_.,，。！!？?、'’"()（）·・~～]/.test(c) || ms.reveal.indexOf(k) >= 0 ? c : "＿"; }).join("") : "";
      return {
        kind: "draw", step: ms.step, drawer: ms.drawer, done: ms.done, total: ms.total, songs: ms.songs, ansClip: rev ? ms.ansClip || null : null,
        options: drawer && ms.step === "choose" ? ms.options.map(function (o) { return o.word; }) : null,
        word: drawer || rev || ms.solved[pid] ? word : null, artist: rev && ms.item ? ms.item.artist || null : null,
        pattern: pattern, hint: ms.hint, canvas: ms.canvas,
        solved: Object.keys(ms.solved), myPts: ms.solved[pid] || null,
        feed: ms.feed.slice(-20).map(function (f) { return { pid: f.pid, ok: !!f.ok, near: !!f.near, text: f.ok ? null : f.near && f.pid !== pid ? null : f.text }; }),
        myClose: ms.close[pid] || null,
        progress: "第 " + ms.done + " / " + ms.total + " 題",
      };
    },
  };

  // ═════════ 傳情畫意（傳話版）═════════
  var TP = { draw: 75, guess: 35 };
  Room.modes.telephone = {
    name: "傳情畫意", minPlayers: 3, needsSongs: drawNeedsSongs,
    start: function (room) {
      var ms = room.ms, n = room.players.length;
      ms.songs = drawNeedsSongs(room);
      ms.pool = ms.songs ? songPool(room) : drawPool(room);
      ms.used = {};
      if (ms.pool.length < n) fail("歌名太少，請在房間設定中多選一些主題或歌手");
      shuffle(room.players);
      room.players.forEach(function (p, i) { p.seat = i; });
      ms.order = room.players.map(function (p) { return p.id; });
      ms.n = n;
      ms.rounds = n <= 4 ? n * 2 : n;
      ms.tag = Math.random().toString(36).slice(2, 6);
      var words = pickWords(room, ms, n);
      ms.books = ms.order.map(function (id, i) { return { owner: id, word: words[i].word, songId: words[i].id || null, pages: [] }; });
      ms.round = -1;
      ms.gc = [];
      room.addLog("傳情畫意開始。每本傳遞 " + ms.rounds + " 頁：畫圖與猜字輪流交替");
      bannerOf(room, "傳情畫意", "第一棒畫出自己的題目，下一棒看圖猜字，再下一棒依照文字畫圖。");
      this.nextRound(room);
    },
    bookOf: function (ms, seat, r) { return ((seat - r) % ms.n + ms.n) % ms.n; },
    nextRound: function (room) {
      var ms = room.ms;
      ms.round++;
      room.qIdx = ms.round + 1;
      if (ms.round >= ms.rounds) return this.toShow(room);
      var type = ms.round % 2 === 0 ? "draw" : "text";
      var self = this;
      ms.order.forEach(function (pid, seat) {
        var b = ms.books[self.bookOf(ms, seat, ms.round)];
        b.pages[ms.round] = type === "draw" ? { by: pid, type: "draw", canvas: "t" + ms.tag + "_" + self.bookOf(ms, seat, ms.round) + "_" + ms.round } : { by: pid, type: "text", text: null };
      });
      ms.done = {};
      ms.step = type === "draw" ? "draw" : "guess";
      room.setTimer((type === "draw" ? TP.draw : TP.guess) * 1000, "p_round");
    },
    act: function (room, pid, a, d) {
      var ms = room.ms, seat = ms.order.indexOf(pid);
      if (seat < 0) fail("你不在本局中");
      if (a === "done" || a === "text") {
        if (ms.step !== "draw" && ms.step !== "guess") fail("目前不是作答階段");
        if (ms.done[pid]) fail("你已提交");
        var page = ms.books[this.bookOf(ms, seat, ms.round)].pages[ms.round];
        if (ms.step === "guess") {
          var t = cleanText(d.text, 24);
          if (!t) fail("請輸入你看到的是什麼");
          page.text = t;
        } else if (a !== "done") fail("請按「完成並提交」");
        ms.done[pid] = true;
        var waiting = ms.order.filter(function (id) { var p = room.player(id); return p && p.connected !== false && !ms.done[id]; });
        if (!waiting.length) this.nextRound(room);
        return;
      }
      if (a === "showNext" || a === "showPrev") {
        if (ms.step !== "show") fail("尚未到播放時間");
        // 好幾個人同時按「下一頁」只算一次，不會一口氣跳過好幾頁
        if (d.at !== undefined && d.at !== ms.showBook + ":" + ms.showPage) return;
        var b = ms.books[ms.showBook];
        if (a === "showPrev") {
          if (ms.showPage > -1) ms.showPage--;
          else if (ms.showBook > 0) { ms.showBook--; ms.showPage = ms.books[ms.showBook].pages.length - 1; }
          return;
        }
        if (ms.showPage < b.pages.length - 1) {
          ms.showPage++;
          // 翻到最後一頁＝公布原本的題目，題目是歌名的話播原曲
          if (ms.showPage === b.pages.length - 1 && b.songId) { var bs = songById(room, b.songId); ms.ansClip = bs ? clipOf(room, bs, 7, 3, 600) : null; }
        }
        else if (ms.showBook < ms.books.length - 1) { ms.showBook++; ms.showPage = -1; ms.ansClip = null; }
        else { room.players.forEach(function (p) { room.scores[p.id] = 0; }); finish(room, "所有本子都已看完"); room.winnerId = null; }
        return;
      }
      fail("無效的操作");
    },
    toShow: function (room) {
      var ms = room.ms;
      ms.books.forEach(function (b) { b.pages.forEach(function (p) { if (p.type === "text" && !p.text) p.text = "（未作答）"; }); });
      ms.step = "show";
      ms.showBook = 0;
      ms.showPage = -1;
      room.clearTimer();
      room.addLog("所有本子已傳遞完畢，一起查看每一本的變化");
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_round" && (ms.step === "draw" || ms.step === "guess")) {
        if (ms.step === "guess") ms.books.forEach(function (b) { var p = b.pages[ms.round]; if (p && !p.text) p.text = "（未作答）"; });
        return this.nextRound(room);
      }
    },
    view: function (room, pid) {
      var ms = room.ms, seat = ms.order.indexOf(pid), task = null;
      if ((ms.step === "draw" || ms.step === "guess") && seat >= 0) {
        var b = ms.books[this.bookOf(ms, seat, ms.round)], prev = ms.round > 0 ? b.pages[ms.round - 1] : null;
        task = {
          type: ms.step, done: !!ms.done[pid],
          prompt: ms.step === "draw" ? (ms.round === 0 ? b.word : prev.text) : null,
          firstPage: ms.round === 0,
          viewCanvas: ms.step === "guess" ? prev.canvas : null,
          canvas: ms.step === "draw" ? b.pages[ms.round].canvas : null,
          mine: ms.step === "guess" ? b.pages[ms.round].text : null,
        };
      }
      var show = null;
      if (ms.step === "show" || room.status === "ended") {
        var sb = ms.books[ms.showBook || 0];
        show = { book: ms.showBook, books: ms.books.length, owner: sb.owner, word: sb.word, ansClip: ms.ansClip || null, page: ms.showPage, pages: sb.pages.length, cur: ms.showPage >= 0 ? sb.pages[ms.showPage] : null, prevText: ms.showPage > 0 && sb.pages[ms.showPage - 1].type === "text" ? sb.pages[ms.showPage - 1].text : null };
      }
      return {
        kind: "telephone", step: ms.step, round: ms.round, rounds: ms.rounds, songs: ms.songs,
        task: task, doneCount: Object.keys(ms.done || {}).length, show: show,
        progress: ms.step === "show" ? "播放第 " + ((ms.showBook || 0) + 1) + " / " + ms.books.length + " 本" : "第 " + (ms.round + 1) + " / " + ms.rounds + " 棒",
      };
    },
  };


  // ═════════ 吹牛骰 ═════════
  // 台灣常見玩法：每人五顆骰子只看得到自己的；輪流喊「幾個幾」，一點可以當任何點數（有人喊過一點就不算萬用）
  // 下一位要喊得更大，或是「開」。開了之後數全場的骰子，不足就是喊的人輸，夠了就是開的人輸；輸的人少一顆骰子
  var DICE = { turn: 40, reveal: function (n) { return 4.8 + 0.5 * n; } }; // reveal：一家一家掀開骰盅數，人多就久一點（畫面的時間軸在 src/bar/view.js）
  Room.modes.dice = {
    name: "吹牛骰", minPlayers: 2, needsSongs: false,
    start: function (room) {
      var ms = room.ms;
      ms.count = {};
      ms.order = shuffle(room.players.map(function (p) { return p.id; }));
      var n = Math.max(3, Math.min(6, Number(room.settings.questions) || 5));
      ms.order.forEach(function (id) { ms.count[id] = n; room.scores[id] = n; });
      ms.round = 0;
      ms.starter = ms.order[0];
      ms.out = [];
      room.addLog("吹牛骰開始。每位玩家 " + n + " 顆骰子，一點可以當作任何點數");
      bannerOf(room, "吹牛骰", "輪流喊「幾個幾」，不相信即可開骰；一點為萬用點數。");
      this.newRound(room);
    },
    alive: function (ms) { return ms.order.filter(function (id) { return ms.count[id] > 0; }); },
    newRound: function (room) {
      var ms = room.ms;
      ms.round++;
      room.qIdx = ms.round;
      ms.dice = {};
      this.alive(ms).forEach(function (id) {
        var d = [];
        for (var i = 0; i < ms.count[id]; i++) d.push(1 + Math.floor(Math.random() * 6));
        ms.dice[id] = d.sort();
      });
      ms.bid = null;
      ms.onesCalled = false;
      ms.history = [];
      ms.turn = ms.starter;
      ms.step = "bid";
      ms.result = null;
      room.setTimer(DICE.turn * 1000, "p_turn");
    },
    total: function (ms) { var t = 0; for (var k in ms.dice) t += ms.dice[k].length; return t; },
    minQty: function (room) { return Math.max(1, this.alive(room.ms).length); },
    next: function (ms, id) { var a = this.alive(ms), i = a.indexOf(id); return a[(i + 1) % a.length]; },
    validBid: function (room, qty, face) {
      var ms = room.ms, b = ms.bid;
      if (!(face >= 1 && face <= 6) || !(qty >= 1)) return "請選擇數量和點數";
      if (qty > this.total(ms)) return "場上只有 " + this.total(ms) + " 顆骰子";
      if (!b) return qty < this.minQty(room) ? "第一位玩家至少須喊 " + this.minQty(room) + " 個" : null;
      if (qty > b.qty || (qty === b.qty && face > b.face)) return null;
      return "須喊得比「" + b.qty + " 個 " + b.face + "」更大：數量更多，或數量相同但點數更大";
    },
    act: function (room, pid, a, d) {
      var ms = room.ms;
      if (ms.step !== "bid") fail("目前不能喊");
      if (pid !== ms.turn) fail("尚未輪到你");
      if (a === "bid") {
        var qty = Math.floor(Number(d.qty)), face = Math.floor(Number(d.face));
        var err = this.validBid(room, qty, face);
        if (err) fail(err);
        ms.bid = { qty: qty, face: face, by: pid };
        if (face === 1) ms.onesCalled = true;
        ms.history.push({ by: pid, qty: qty, face: face });
        ms.turn = this.next(ms, pid);
        return room.setTimer(DICE.turn * 1000, "p_turn");
      }
      if (a === "open") {
        if (!ms.bid) fail("尚無玩家喊，不能開");
        return this.open(room, pid);
      }
      fail("無效的操作");
    },
    open: function (room, pid) {
      var ms = room.ms, b = ms.bid, wild = !ms.onesCalled && b.face !== 1, cnt = 0;
      for (var k in ms.dice) ms.dice[k].forEach(function (v) { if (v === b.face || (wild && v === 1)) cnt++; });
      var loser = cnt >= b.qty ? pid : b.by;
      ms.count[loser]--;
      room.scores[loser] = ms.count[loser];
      ms.result = { opener: pid, bid: b, count: cnt, wild: wild, loser: loser };
      ms.step = "reveal";
      room.addLog(name(room, pid) + " 開了「" + b.qty + " 個 " + b.face + "」");
      ms.logs = ["場上有 " + cnt + " 個 " + b.face + (wild ? "（含萬用的一點）" : "") + "，" + name(room, loser) + " 失去 1 顆骰子"]; // 數完才寫進對局紀錄，不要先講出答案
      if (ms.count[loser] === 0) { ms.out.push(loser); ms.logs.push(name(room, loser) + " 的骰子已用完，出局"); }
      ms.starter = ms.count[loser] > 0 ? loser : this.next(ms, loser);
      room.setTimer(DICE.reveal(Object.keys(ms.dice).length) * 1000, "p_next");
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_turn" && ms.step === "bid") {
        if (ms.bid) { room.addLog(name(room, ms.turn) + " 時間到，自動開"); return this.open(room, ms.turn); }
        var q = this.minQty(room);
        ms.bid = { qty: q, face: 2, by: ms.turn };
        ms.history.push({ by: ms.turn, qty: q, face: 2, auto: true });
        room.addLog(name(room, ms.turn) + " 時間到，自動喊「" + q + " 個 2」");
        ms.turn = this.next(ms, ms.turn);
        return room.setTimer(DICE.turn * 1000, "p_turn");
      }
      if (kind === "p_next" && ms.step === "reveal") {
        (ms.logs || []).forEach(function (t) { room.addLog(t); });
        ms.logs = [];
        var alive = this.alive(ms);
        if (alive.length <= 1) return finish(room, name(room, alive[0]) + " 留到最後，獲勝");
        return this.newRound(room);
      }
    },
    view: function (room, pid) {
      var ms = room.ms, rev = ms.step === "reveal" || room.status === "ended";
      var counts = {};
      ms.order.forEach(function (id) { counts[id] = ms.count[id]; });
      return {
        kind: "dice", step: ms.step, round: ms.round, turn: ms.turn, bid: ms.bid, history: ms.history,
        myDice: ms.dice[pid] || [], counts: counts, total: this.total(ms), minQty: this.minQty(room),
        wild: !ms.onesCalled, allDice: rev ? ms.dice : null, result: rev ? ms.result : null, order: ms.order,
        progress: "第 " + ms.round + " 輪",
      };
    },
  };

  // ═════════ 歌卡比大小 ═════════
  // 每人五張歌卡（只看得到歌名和歌手），每輪一個題目，大家同時出一張。客觀題比數據，主觀題大家投票
  var CARD_TOPICS = [
    { id: "yearNew", text: "哪首歌最新？", kind: "max", get: function (s) { return s.year || null; }, unit: "年" },
    { id: "yearOld", text: "哪首歌最老？", kind: "min", get: function (s) { return s.year || null; }, unit: "年" },
    { id: "titleLong", text: "哪首歌的歌名最長？", kind: "max", get: function (s) { return Array.from(norm(s.title)).length; }, unit: "字" },
    { id: "titleShort", text: "哪首歌的歌名最短？", kind: "min", get: function (s) { return Array.from(norm(s.title)).length; }, unit: "字" },
    { id: "lyricLong", text: "哪首歌的歌詞最多？", kind: "max", get: function (s) { return s.lyricsAll ? Array.from(lyricNorm(s.lyricsAll)).length : null; }, unit: "字", lyrics: true },
    { id: "debutOld", text: "哪首歌的歌手出道最早？", note: "以歌單裡這位歌手最早的一首歌為準", kind: "min", get: function (s) { return s.artistFirst || s.year || null; }, unit: "年" },
    { id: "debutNew", text: "哪首歌的歌手出道最晚？", note: "以歌單裡這位歌手最早的一首歌為準", kind: "max", get: function (s) { return s.artistFirst || s.year || null; }, unit: "年" },
    { id: "artistHot", text: "哪首歌的歌手在歌單裡最多首歌？", kind: "max", get: function (s) { return s.artistCount || null; }, unit: "首" },
    { id: "v_breakup", text: "最適合分手的時候唱？", kind: "vote" },
    { id: "v_wedding", text: "最適合在婚禮上播？", kind: "vote" },
    { id: "v_ktv", text: "最適合當 KTV 的第一首？", kind: "vote" },
    { id: "v_summer", text: "最有夏天的感覺？", kind: "vote" },
    { id: "v_night", text: "最適合失眠的深夜聽？", kind: "vote" },
    { id: "v_chorus", text: "最適合大家一起大合唱？", kind: "vote" },
    { id: "v_child", text: "最能代表我們的童年？", kind: "vote" },
    { id: "v_mom", text: "最適合唱給媽媽聽？", kind: "vote" },
    { id: "v_drive", text: "最適合開車兜風時聽？", kind: "vote" },
    { id: "v_cry", text: "最容易讓人聽到哭？", kind: "vote" },
  ];
  var CARDS = { pick: 40, vote: 30, reveal: 10, hand: 5 };
  Room.modes.cards = {
    name: "歌卡比大小", minPlayers: 2, needsSongs: true, songLists: ["deck"],
    start: function (room) {
      var ms = room.ms;
      var pool = shuffle(room.songs.filter(function (s) { return s.year > 1900; }));
      var need = room.players.length * CARDS.hand + 30;
      if (pool.length < need) fail("歌太少了，請在房間設定中多選一些主題、語言或歌手");
      ms.deck = pool.map(function (s) { return s.id; });
      ms.hands = {};
      room.players.forEach(function (p) { ms.hands[p.id] = ms.deck.splice(0, CARDS.hand); room.scores[p.id] = 0; });
      ms.total = Math.max(3, Math.min(15, Number(room.settings.questions) || 8));
      ms.round = 0;
      ms.usedTopics = {};
      room.addLog("歌卡比大小開始。每人 " + CARDS.hand + " 張歌卡，共 " + ms.total + " 題");
      bannerOf(room, "歌卡比大小", "依照題目，從手牌中選出最符合的一首歌。");
      this.next(room);
    },
    topic: function (room) {
      var ms = room.ms, n = room.players.length;
      var list = CARD_TOPICS.filter(function (t) { return !ms.usedTopics[t.id] && (t.kind !== "vote" || n >= 3); });
      if (!list.length) { ms.usedTopics = {}; list = CARD_TOPICS.filter(function (t) { return t.kind !== "vote" || n >= 3; }); }
      var objective = list.filter(function (t) { return t.kind !== "vote"; }), votes = list.filter(function (t) { return t.kind === "vote"; });
      var t = votes.length && (Math.random() < 0.4 || !objective.length) ? pick(votes) : pick(objective);
      ms.usedTopics[t.id] = 1;
      return t;
    },
    next: function (room) {
      var ms = room.ms;
      if (ms.round >= ms.total) return finish(room, "全部 " + ms.total + " 題比較完畢");
      ms.round++;
      room.qIdx = ms.round;
      var t = this.topic(room);
      ms.topicId = t.id;
      ms.played = {};
      ms.votes = {};
      ms.result = null;
      ms.step = "pick";
      room.setTimer(CARDS.pick * 1000, "p_pick");
    },
    topicOf: function (ms) { return CARD_TOPICS.filter(function (t) { return t.id === ms.topicId; })[0]; },
    act: function (room, pid, a, d) {
      var ms = room.ms;
      if (a === "play") {
        if (ms.step !== "pick") fail("目前無法出牌");
        if (ms.played[pid]) fail("你已出牌");
        var id = String(d.card || "");
        if (ms.hands[pid].indexOf(id) < 0) fail("你的手牌中沒有這張歌卡");
        ms.played[pid] = id;
        var left = room.players.filter(function (p) { return p.connected !== false && !ms.played[p.id]; });
        if (!left.length) this.afterPick(room);
        return;
      }
      if (a === "vote") {
        if (ms.step !== "vote") fail("目前不是投票階段");
        if (!ms.played[pid]) fail("本輪你沒有出牌，無法投票");
        if (ms.votes[pid]) fail("你已投過票");
        if (!ms.played[d.target] || d.target === pid) fail("請投給其他玩家打出的歌");
        ms.votes[pid] = d.target;
        var waiting = room.players.filter(function (p) { return p.connected !== false && ms.played[p.id] && !ms.votes[p.id]; });
        if (!waiting.length) this.reveal(room);
        return;
      }
      fail("無效的操作");
    },
    afterPick: function (room) {
      var ms = room.ms;
      // 沒出牌的人，系統幫他隨便出一張
      room.players.forEach(function (p) { if (!ms.played[p.id] && ms.hands[p.id].length && p.connected !== false) ms.played[p.id] = pick(ms.hands[p.id]); });
      var t = this.topicOf(ms);
      if (t.kind === "vote" && Object.keys(ms.played).length >= 3) {
        ms.step = "vote";
        return room.setTimer(CARDS.vote * 1000, "p_vote");
      }
      this.reveal(room);
    },
    reveal: function (room) {
      var ms = room.ms, t = this.topicOf(ms), vals = {}, winners = [];
      var ids = Object.keys(ms.played);
      if (t.kind === "vote") {
        ids.forEach(function (id) { vals[id] = 0; });
        for (var v in ms.votes) vals[ms.votes[v]] = (vals[ms.votes[v]] || 0) + 1;
        var mx = Math.max.apply(null, ids.map(function (id) { return vals[id]; }));
        if (mx > 0) winners = ids.filter(function (id) { return vals[id] === mx; });
      } else {
        ids.forEach(function (id) { vals[id] = t.get(songById(room, ms.played[id]) || {}); });
        var known = ids.filter(function (id) { return vals[id] != null; });
        if (known.length) {
          var best = t.kind === "max" ? Math.max.apply(null, known.map(function (id) { return vals[id]; })) : Math.min.apply(null, known.map(function (id) { return vals[id]; }));
          winners = known.filter(function (id) { return vals[id] === best; });
        }
      }
      winners.forEach(function (id) { addScore(room, id, 1); });
      ms.result = { vals: vals, winners: winners, votes: ms.votes };
      // 出過的牌丟掉，補一張新的
      ids.forEach(function (id) {
        var h = ms.hands[id], i = h.indexOf(ms.played[id]);
        if (i >= 0) h.splice(i, 1);
        var nc = ms.deck.shift();
        if (nc) h.push(nc);
      });
      // 播放贏家那首歌的片段
      var ws = winners.length ? songById(room, ms.played[winners[0]]) : null;
      ms.clip = ws ? clipOf(room, ws, 8, 2, 1200) : null;
      ms.step = "reveal";
      room.addLog("「" + t.text + "」" + (winners.length ? winners.map(function (id) { return name(room, id); }).join("、") + " 贏得本題" : "本題無人得分"));
      room.setTimer(CARDS.reveal * 1000, "p_next");
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_pick" && ms.step === "pick") return this.afterPick(room);
      if (kind === "p_vote" && ms.step === "vote") return this.reveal(room);
      if (kind === "p_next" && ms.step === "reveal") return this.next(room);
    },
    view: function (room, pid) {
      var ms = room.ms, t = this.topicOf(ms) || {}, rev = ms.step === "reveal" || room.status === "ended";
      function card(id) { var s = songById(room, id) || {}; return { id: id, title: s.title, artist: s.artist, art: rev ? s.art || "" : "" }; }
      var played = null;
      if (ms.step === "vote" || rev) {
        played = Object.keys(ms.played).map(function (p) {
          var c = card(ms.played[p]);
          c.by = p;
          if (rev && ms.result) { c.val = ms.result.vals[p]; c.win = ms.result.winners.indexOf(p) >= 0; }
          return c;
        });
      }
      return {
        kind: "cards", step: ms.step, round: ms.round, total: ms.total,
        topic: { text: t.text, note: t.note || null, vote: t.kind === "vote", unit: t.unit || "", lyrics: !!t.lyrics },
        hand: (ms.hands[pid] || []).map(card), myPlay: ms.played[pid] || null,
        playedCount: Object.keys(ms.played || {}).length, played: played,
        myVote: (ms.votes || {})[pid] || null, votedCount: Object.keys(ms.votes || {}).length,
        clip: rev ? ms.clip : null,
        progress: "第 " + ms.round + " / " + ms.total + " 題",
      };
    },
  };


  // ═════════ 關鍵字接唱（輪流接力版）═════════
  // 每輪一個字，大家輪流：先說歌名，再唱出含有這個字的歌詞；同一輪的歌不能重複，接不下去就出局，最後留下的人得分
  var KC = { turn: 40, check: 10, vote: 12, reveal: 6 };
  Room.modes.kwchain = {
    name: "關鍵字接唱（接力）", minPlayers: 2, needsSongs: false,
    start: function (room) {
      var ms = room.ms;
      ms.total = Math.max(1, Math.min(15, Number(room.settings.questions) || 5));
      ms.deck = shuffle(KW_WORDS.slice());
      ms.round = 0;
      ms.order = shuffle(room.players.map(function (p) { return p.id; }));
      room.addLog("關鍵字接唱（接力）開始。共 " + ms.total + " 輪");
      bannerOf(room, "接力接唱", "輪流直接唱出含有這個字的歌，系統會辨識歌曲；歌曲不能重複，無法接唱即出局。");
      this.newRound(room);
    },
    newRound: function (room) {
      var ms = room.ms;
      if (ms.round >= ms.total) return finish(room, "全部 " + ms.total + " 輪結束");
      ms.round++;
      room.qIdx = ms.round;
      ms.word = ms.deck.shift() || pick(KW_WORDS);
      var k = (ms.round - 1) % ms.order.length;
      ms.alive = ms.order.slice(k).concat(ms.order.slice(0, k)).filter(function (id) { return room.player(id); });
      ms.used = [];
      ms.out = [];
      ms.turn = ms.alive[0];
      ms.sung = null;
      ms.votes = {};
      ms.winner = null;
      ms.note = "";
      ms.check = null;
      ms.step = "turn";
      room.setTimer(KC.turn * 1000, "p_turn");
    },
    act: function (room, pid, a, d) {
      var ms = room.ms;
      if (a === "sing") {
        if (ms.step !== "turn" || pid !== ms.turn) fail("尚未輪到你");
        var title = cleanText(d.title, 30);
        if (title && ms.used.some(function (u) { return sameWord(u.title, title) || (u.song && sameWord(u.song.title, title)); })) fail("〈" + title + "〉本輪已有玩家唱過，請換一首");
        var tr = d.stt && typeof d.transcript === "string" ? d.transcript.slice(0, 200) : null;
        ms.sung = { by: pid, title: title, transcript: tr, song: null };
        if (tr == null) return this.toVote(room, "系統無法聽寫，請所有玩家判定", true);
        if (!kwSang(tr, ms.word, [title])) return this.toVote(room, "系統未聽到「" + ms.word + "」，或演唱的字數太少", false);
        kwNewCheck(ms, title, tr);
        ms.step = "check";
        return room.setTimer(KC.check * 1000, "p_check");
      }
      if (a === "vote") {
        if (ms.step !== "vote") fail("目前不是投票階段");
        if (pid === ms.turn) fail("演唱者無須投票");
        if (pid in ms.votes) fail("你已投過票");
        ms.votes[pid] = !!d.ok;
        var left = room.players.filter(function (p) { return p.id !== ms.turn && p.connected !== false && !(p.id in ms.votes); });
        if (!left.length) this.tally(room);
        return;
      }
      if (a === "giveup") {
        if (ms.step !== "turn" || pid !== ms.turn) fail("尚未輪到你");
        return this.eliminate(room, "放棄");
      }
      fail("無效的操作");
    },
    checked: function (room, id, res) {
      var ms = room.ms;
      if (ms.step !== "check" || !ms.check || ms.check.id !== id) return;
      var j = kwJudge(res, ms.check.title, ms.word);
      ms.check = null;
      if (j.song) ms.sung.song = j.song;
      if (j.pass && j.song.id && ms.used.some(function (u) { return u.song && u.song.id === j.song.id; })) return this.eliminate(room, "唱了本輪已有玩家唱過的" + songLine(j.song));
      if (j.pass) return this.pass(room, "auto");
      this.toVote(room, j.note, j.soft);
    },
    toVote: function (room, note, soft) {
      var ms = room.ms;
      ms.note = note || "";
      var voters = room.players.filter(function (p) { return p.id !== ms.turn && p.connected !== false; });
      if (!voters.length) return soft ? this.pass(room, "solo") : this.eliminate(room, "演唱未過關");
      ms.step = "vote";
      ms.votes = {};
      room.setTimer(KC.vote * 1000, "p_vote");
    },
    tally: function (room) {
      var ms = room.ms, yes = 0, no = 0;
      for (var k in ms.votes) ms.votes[k] ? yes++ : no++;
      if (yes >= no && yes > 0) return this.pass(room, "vote");
      this.eliminate(room, "演唱未過關");
    },
    pass: function (room, by) {
      var ms = room.ms;
      ms.used.push({ by: ms.turn, title: ms.sung.title, song: ms.sung.song || null });
      room.addLog(name(room, ms.turn) + " 唱了" + (ms.sung.song ? songLine(ms.sung.song) : ms.sung.title ? "〈" + ms.sung.title + "〉" : "") + "，過關" + (by === "auto" ? "（系統比對歌詞通過）" : by === "vote" ? "（玩家投票通過）" : ""));
      this.advance(room, false);
    },
    eliminate: function (room, why) {
      var ms = room.ms;
      room.addLog(name(room, ms.turn) + " " + why + "，本輪出局");
      ms.out.push(ms.turn);
      this.advance(room, true);
    },
    advance: function (room, removed) {
      var ms = room.ms, i = ms.alive.indexOf(ms.turn);
      if (removed) ms.alive.splice(i, 1); else i++;
      ms.sung = null;
      ms.votes = {};
      ms.note = "";
      ms.check = null;
      if (ms.alive.length <= 1) {
        ms.winner = ms.alive[0] || null;
        if (ms.winner) { addScore(room, ms.winner, 100); room.addLog(name(room, ms.winner) + " 留到最後，本輪 +100"); }
        ms.step = "reveal";
        return room.setTimer(KC.reveal * 1000, "p_next");
      }
      ms.turn = ms.alive[i % ms.alive.length];
      ms.step = "turn";
      room.setTimer(KC.turn * 1000, "p_turn");
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_turn" && ms.step === "turn") return this.eliminate(room, "時間到");
      if (kind === "p_check" && ms.step === "check") { ms.check = null; return this.toVote(room, "歌詞查詢逾時，請所有玩家判定", true); }
      if (kind === "p_vote" && ms.step === "vote") return this.tally(room);
      if (kind === "p_next" && ms.step === "reveal") return this.newRound(room);
    },
    view: function (room, pid) {
      var ms = room.ms;
      return {
        kind: "kwchain", step: ms.step, word: ms.word, round: ms.round, total: ms.total,
        turn: ms.turn, alive: ms.alive, out: ms.out, used: ms.used,
        sung: ms.sung, note: ms.note || "", checking: ms.step === "check" && ms.check ? ms.check.title : null,
        voted: Object.keys(ms.votes || {}), myVote: pid in (ms.votes || {}) ? ms.votes[pid] : null,
        winner: ms.winner,
        progress: "第 " + ms.round + " / " + ms.total + " 輪",
      };
    },
  };

  // ═════════ 德國心臟病（Halli Galli）═════════
  // 56 張水果牌（四種水果，每種 1 個×5、2 個×3、3 個×3、4 個×2、5 個×1）平分給大家，牌面朝下。
  // 輪流把自己最上面一張翻到面前；桌上「最上面那幾張」裡，某一種水果加起來剛好 5 個就搶著按鈴。
  // 最快按對的人收走桌上所有翻開的牌；按錯要給其他人每人一張。沒牌的人出局，時間到時牌最多的人贏。
  // 網路有延遲，所以比的是「看到這張牌之後多快按鈴」（各自手機量的反應時間），不是誰的訊息先到。
  var HG = { flip: 4, window: 700, windowMin: 300, pause: 2.5 };
  var HG_FRUITS = [{ e: "🍓", n: "草莓" }, { e: "🍌", n: "香蕉" }, { e: "🍇", n: "葡萄" }, { e: "🍊", n: "橘子" }];
  Room.modes.halli = {
    name: "德國心臟病", minPlayers: 2, needsSongs: false,
    start: function (room) {
      var ms = room.ms, cards = [];
      [1, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5].forEach(function (n) { for (var f = 0; f < 4; f++) cards.push({ f: f, n: n }); });
      cards = shuffle(cards);
      ms.order = shuffle(room.players.map(function (p) { return p.id; }));
      ms.deck = {}; ms.up = {};
      ms.order.forEach(function (id) { ms.deck[id] = []; ms.up[id] = []; });
      cards.forEach(function (c, i) { ms.deck[ms.order[i % ms.order.length]].push(c); });
      ms.turn = ms.order[0];
      ms.seq = 0; ms.boards = {}; ms.collected = 0;
      ms.rings = []; ms.ringSeen = {};
      ms.last = null;
      ms.minutes = Math.max(1, Math.min(15, Number(room.settings.questions) || 5));
      ms.endsAt = room.now() + ms.minutes * 60000;
      ms.step = "play";
      this.score(room);
      room.addLog("德國心臟病開始。每位玩家 " + ms.deck[ms.order[0]].length + " 張牌，桌上同一種水果剛好 5 個即可按鈴");
      bannerOf(room, "德國心臟病", "玩家輪流翻牌，同一種水果剛好 5 個時搶先按鈴。");
      room.setTimer(HG.flip * 1000, "p_flip");
    },
    total: function (ms, id) { return ms.deck[id].length + ms.up[id].length; },
    score: function (room) { var ms = room.ms, self = this; ms.order.forEach(function (id) { room.scores[id] = self.total(ms, id); }); },
    alive: function (ms) { var self = this; return ms.order.filter(function (id) { return self.total(ms, id) > 0; }); },
    board: function (ms) { var b = {}; ms.order.forEach(function (id) { var u = ms.up[id]; b[id] = u.length ? u[u.length - 1] : null; }); return b; },
    fiveOf: function (board) {
      var sum = [0, 0, 0, 0];
      for (var k in board) if (board[k]) sum[board[k].f] += board[k].n;
      return sum.indexOf(5);
    },
    // 第一個人按鈴後要等一下才結算：連線比較慢的人按得快，訊號卻比較晚到，不等的話會輸給按得慢的人。
    // 伺服器知道每個人的連線延遲時（room.lag，server/room.js 填），等「最慢那位的來回時間＋0.2 秒」就夠了；不知道就等滿 0.7 秒
    wait: function (room) {
      var L = room.lag;
      return L && L.all && L.max >= 0 ? Math.min(HG.window, Math.max(HG.windowMin, Math.round(L.max) + 200)) : HG.window;
    },
    nextTurn: function (ms, from) {
      var i = ms.order.indexOf(from);
      for (var k = 1; k <= ms.order.length; k++) { var id = ms.order[(i + k) % ms.order.length]; if (ms.deck[id].length) return id; }
      return null;
    },
    flip: function (room) {
      var ms = room.ms, p = ms.turn;
      if (room.now() >= ms.endsAt) return this.timeUp(room);
      if (!p || !ms.deck[p].length) { ms.turn = this.nextTurn(ms, p); if (!ms.turn) return this.timeUp(room); p = ms.turn; }
      ms.up[p].push(ms.deck[p].shift());
      ms.seq++;
      ms.boards[ms.seq] = this.board(ms);
      delete ms.boards[ms.seq - 3];
      ms.turn = this.nextTurn(ms, p) || p;
      room.qIdx = ms.seq;
      room.setTimer(HG.flip * 1000, "p_flip");
    },
    act: function (room, pid, a, d) {
      var ms = room.ms;
      if (a === "flip") {
        if (ms.step !== "play") fail("請稍候，正在結算");
        if (pid !== ms.turn) fail("尚未輪到你翻開牌");
        return this.flip(room);
      }
      if (a === "ring") {
        if (ms.step !== "play") fail("已有玩家按鈴");
        var seq = Math.floor(Number(d.seq));
        if (!ms.boards[seq]) fail("這張牌已失效");
        var key = pid + "@" + seq;
        if (ms.ringSeen[key]) return;
        ms.ringSeen[key] = 1;
        var rt = Number(d.rt);
        if (!(rt >= 0 && rt < 60000)) rt = 60000;
        ms.rings.push({ pid: pid, seq: seq, rt: rt, n: ms.rings.length });
        if (ms.rings.length === 1) {
          // 第一聲鈴馬上讓大家知道（聽到鈴聲、看到是誰按的），結果等一下才公布
          ms.bellN = (ms.bellN || 0) + 1;
          ms.bell = { pid: pid, n: ms.bellN };
          room.later(this.wait(room), "ring");
        }
        // 還有牌、還在線上的人都按了：不用再等
        var can = this.alive(ms).filter(function (id) { var q = room.player(id); return q && q.connected !== false && !q.left; });
        if (can.length > 1 && can.every(function (id) { return ms.rings.some(function (r) { return r.pid === id; }); })) this.resolve(room);
        return;
      }
      fail("無效的操作");
    },
    later: function (room, kind) { var ms = room.ms; if (kind === "ring" && ms.step === "play" && ms.rings.length) this.resolve(room); },
    resolve: function (room) {
      var ms = room.ms, self = this;
      var rings = ms.rings.slice().sort(function (x, y) { return x.rt - y.rt || x.n - y.n; });
      ms.rings = []; ms.bell = null;
      var winner = null, wrong = [], fruit = -1;
      rings.forEach(function (r) {
        var f = r.seq > ms.collected ? self.fiveOf(ms.boards[r.seq]) : -1;
        if (f >= 0 && !winner) { winner = r; fruit = f; }
        else if (f < 0 && r.seq > ms.collected) wrong.push(r.pid);
      });
      var res = { win: null, n: 0, fruit: fruit, wrong: [], rt: null };
      if (winner) {
        var got = [];
        ms.order.forEach(function (id) { got = got.concat(ms.up[id]); ms.up[id] = []; });
        ms.deck[winner.pid] = ms.deck[winner.pid].concat(shuffle(got));
        ms.collected = ms.seq;
        res.win = winner.pid; res.n = got.length; res.rt = Math.round(winner.rt / 10) / 100;
        room.addLog(name(room, winner.pid) + " 最快按鈴（" + res.rt + " 秒），收取 " + got.length + " 張牌");
      }
      wrong.forEach(function (id) {
        if (id === res.win) return;
        var gave = 0;
        self.alive(ms).forEach(function (o) {
          if (o === id || !ms.deck[id].length) return;
          ms.deck[o].push(ms.deck[id].pop());
          gave++;
        });
        res.wrong.push({ pid: id, gave: gave });
        room.addLog(name(room, id) + " 按錯，支付其他玩家每人 1 張（共 " + gave + " 張）");
      });
      ms.last = res;
      ms.lastSeq = (ms.lastSeq || 0) + 1;
      res.seq = ms.lastSeq;
      this.score(room);
      ms.order.forEach(function (id) { if (!self.total(ms, id) && !(ms.outLogged || {})[id]) { ms.outLogged = ms.outLogged || {}; ms.outLogged[id] = 1; room.addLog(name(room, id) + " 的牌已用完，出局"); } });
      var alive = this.alive(ms);
      if (alive.length <= 1) return finish(room, name(room, alive[0]) + " 收取了所有的牌，獲勝");
      if (!ms.deck[ms.turn] || !ms.deck[ms.turn].length) ms.turn = this.nextTurn(ms, ms.turn);
      ms.step = "pause";
      room.setTimer(HG.pause * 1000, "p_resume");
    },
    timeUp: function (room) {
      var ms = room.ms;
      this.score(room);
      var best = this.alive(ms).sort(function (x, y) { return room.scores[y] - room.scores[x]; })[0];
      finish(room, ms.turn ? "時間到。" + name(room, best) + " 的牌最多，獲勝" : "所有玩家都已翻完。" + name(room, best) + " 的牌最多，獲勝");
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_flip" && ms.step === "play") return this.flip(room);
      if (kind === "p_resume" && ms.step === "pause") {
        if (room.now() >= ms.endsAt) return this.timeUp(room);
        ms.step = "play";
        return room.setTimer(HG.flip * 1000, "p_flip");
      }
    },
    view: function (room, pid) {
      var ms = room.ms, self = this, tops = this.board(ms), deck = {}, up = {};
      ms.order.forEach(function (id) { deck[id] = ms.deck[id].length; up[id] = ms.up[id].length; });
      return {
        kind: "halli", step: ms.step, order: ms.order, turn: ms.turn, seq: ms.seq, tops: tops, deck: deck, up: up,
        fruits: HG_FRUITS, last: ms.last, bell: ms.step === "play" && ms.bell || null, endsAt: ms.endsAt, out: ms.order.filter(function (id) { return !self.total(ms, id); }),
        progress: "剩 " + Math.max(0, Math.ceil((ms.endsAt - room.now()) / 60000)) + " 分鐘",
      };
    },
  };

  // ═════════ UNO ═════════
  // 108 張：紅黃綠藍各有 0 一張、1～9 各兩張、禁止／迴轉／+2 各兩張，另外萬用、萬用 +4 各四張。每人 7 張。
  // 出牌要同顏色、同數字或同符號，萬用牌隨時可以出並指定顏色。出不了就抽一張，抽到能出的可以馬上出。
  // 剩一張時要按「UNO!」，沒按被別人抓到要罰抽兩張。先出完的人贏這局，得分是其他人手上牌的點數。
  var UNO = { turn: 30, roundEnd: 7, hand: 7 };
  var UNO_COLORS = { r: "紅", y: "黃", g: "綠", b: "藍" };
  Room.modes.uno = {
    name: "UNO", minPlayers: 2, needsSongs: false,
    start: function (room) {
      var ms = room.ms;
      ms.order = shuffle(room.players.map(function (p) { return p.id; }));
      ms.rounds = Math.max(1, Math.min(10, Number(room.settings.questions) || 1));
      ms.round = 0;
      ms.stack = room.settings.unoStack !== "off";
      ms.order.forEach(function (id) { room.scores[id] = 0; });
      room.addLog("UNO 開始。共 " + ms.rounds + " 局，每位玩家 " + UNO.hand + " 張牌" + (ms.stack ? "，+2／+4 可以疊加" : ""));
      bannerOf(room, "UNO", "可以打出同顏色、同數字或同符號的牌，剩 1 張時須點選「UNO!」。");
      this.newRound(room);
    },
    makeDeck: function () {
      var d = [], n = 0;
      function add(c, v) { d.push({ id: "u" + (n++), c: c, v: v }); }
      ["r", "y", "g", "b"].forEach(function (c) {
        add(c, "0");
        for (var k = 0; k < 2; k++) { for (var i = 1; i <= 9; i++) add(c, String(i)); add(c, "skip"); add(c, "rev"); add(c, "d2"); }
      });
      for (var w = 0; w < 4; w++) { add("w", "wild"); add("w", "w4"); }
      return shuffle(d);
    },
    newRound: function (room) {
      var ms = room.ms;
      ms.round++;
      room.qIdx = ms.round;
      ms.deck = this.makeDeck();
      ms.hands = {};
      ms.order.forEach(function (id) { ms.hands[id] = ms.deck.splice(0, UNO.hand); });
      var i = ms.deck.findIndex(function (c) { return /^\d$/.test(c.v); });
      ms.pile = ms.deck.splice(i, 1);
      ms.color = ms.pile[0].c;
      ms.dir = 1;
      ms.turn = ms.order[(ms.round - 1) % ms.order.length];
      ms.drawn = null; ms.uno = {}; ms.risk = null; ms.last = null; ms.roundWin = null; ms.pending = 0;
      ms.step = "play";
      if (ms.round > 1) room.addLog("第 " + ms.round + " 局開始");
      room.setTimer(UNO.turn * 1000, "p_turn");
    },
    top: function (ms) { return ms.pile[ms.pile.length - 1]; },
    playable: function (ms, c) {
      var t = this.top(ms);
      if (ms.pending) return c.v === "w4" || (c.v === "d2" && t.v === "d2"); // 疊加中：+2 只能疊在 +2 上，+4 兩種都能疊
      return c.c === "w" || c.c === ms.color || c.v === t.v;
    },
    draw: function (ms, id, n) {
      var got = [];
      for (var k = 0; k < n; k++) {
        if (!ms.deck.length) {
          var top = ms.pile.pop();
          ms.deck = shuffle(ms.pile);
          ms.pile = [top];
          if (!ms.deck.length) break;
        }
        var c = ms.deck.pop();
        ms.hands[id].push(c);
        got.push(c);
      }
      if (ms.hands[id].length > 1) ms.uno[id] = false;
      return got;
    },
    nth: function (ms, from, k) { var n = ms.order.length, i = ms.order.indexOf(from); return ms.order[(((i + ms.dir * k) % n) + n) % n]; },
    advance: function (room, from, k) {
      var ms = room.ms;
      ms.turn = this.nth(ms, from, k || 1);
      ms.drawn = null;
      room.setTimer(UNO.turn * 1000, "p_turn");
    },
    label: function (c) {
      var v = { skip: "禁止", rev: "迴轉", d2: "+2", wild: "萬用", w4: "萬用 +4" }[c.v] || c.v;
      return (c.c === "w" ? "" : UNO_COLORS[c.c]) + v;
    },
    act: function (room, pid, a, d) {
      var ms = room.ms;
      if (a === "uno") {
        if (ms.step !== "play") fail("本局已結束");
        if (ms.hands[pid].length > 2) fail("手牌剩 2 張以下才能宣告 UNO");
        ms.uno[pid] = true;
        if (ms.risk === pid) ms.risk = null;
        room.addLog(name(room, pid) + "：「UNO!」");
        return;
      }
      if (a === "catch") {
        var t = ms.risk;
        if (!t || t === pid || ms.hands[t].length !== 1 || ms.uno[t]) fail("目前沒有可抓的玩家");
        this.draw(ms, t, 2);
        ms.risk = null;
        ms.last = { by: pid, text: "抓到 " + name(room, t) + " 未宣告 UNO，罰抽 2 張" };
        room.addLog(name(room, pid) + " 抓到 " + name(room, t) + " 未宣告 UNO，罰抽 2 張");
        return;
      }
      if (ms.step !== "play") fail("本局已結束");
      if (pid !== ms.turn) fail("尚未輪到你");
      if (ms.risk && ms.risk !== pid) ms.risk = null; // 下一位開始動作後就不能抓了
      var hand = ms.hands[pid];
      if (a === "play") {
        var idx = hand.findIndex(function (c) { return c.id === d.card; });
        if (idx < 0) fail("你沒有這張牌");
        var c = hand[idx];
        if (ms.drawn && c.id !== ms.drawn) fail("抽牌後只能打出剛抽到的牌，或點選「跳過」");
        if (!this.playable(ms, c)) fail(ms.pending ? (this.top(ms).v === "w4" ? "上一張為 +4，只能再疊加 +4，否則抽取 " + ms.pending + " 張" : "只能疊加 +2 或 +4，否則抽取 " + ms.pending + " 張") : "這張無法打出：須為同顏色、同數字或同符號");
        if (c.c === "w" && !UNO_COLORS[d.color]) fail("請選擇一個顏色");
        hand.splice(idx, 1);
        ms.pile.push(c);
        ms.color = c.c === "w" ? d.color : c.c;
        var text = name(room, pid) + " 打出 " + this.label(c) + (c.c === "w" ? "，指定" + UNO_COLORS[ms.color] + "色" : "");
        if (hand.length === 1 && !ms.uno[pid]) ms.risk = pid;
        if (!hand.length) return this.roundOver(room, pid, text);
        var skip = 1, n = ms.order.length;
        if (c.v === "rev") { ms.dir *= -1; if (n === 2) skip = 2; }
        if (c.v === "skip") skip = 2;
        if ((c.v === "d2" || c.v === "w4") && ms.stack) {
          ms.pending += c.v === "d2" ? 2 : 4;
          text += "，" + name(room, this.nth(ms, pid, 1)) + " 須抽取 " + ms.pending + " 張，或再疊加";
        } else if (c.v === "d2" || c.v === "w4") {
          var victim = this.nth(ms, pid, 1), k = c.v === "d2" ? 2 : 4;
          this.draw(ms, victim, k);
          text += "，" + name(room, victim) + " 抽取 " + k + " 張、跳過";
          skip = 2;
        } else if (c.v === "skip" || (c.v === "rev" && n === 2)) text += "，" + name(room, this.nth(ms, pid, 1)) + " 被跳過";
        else if (c.v === "rev") text += "，改變方向";
        ms.last = { by: pid, text: text };
        room.addLog(text);
        return this.advance(room, pid, skip);
      }
      if (a === "draw" && ms.pending) return this.takePending(room, pid, "");
      if (a === "draw") {
        if (ms.drawn) fail("已抽過牌，請打出剛抽到的牌或點選「跳過」");
        var got = this.draw(ms, pid, 1)[0];
        if (!got) { ms.last = { by: pid, text: name(room, pid) + " 沒有牌可抽，跳過" }; return this.advance(room, pid, 1); }
        if (!this.playable(ms, got)) { ms.last = { by: pid, text: name(room, pid) + " 抽取 1 張，無法打出，輪到下一位" }; return this.advance(room, pid, 1); }
        ms.drawn = got.id;
        ms.last = { by: pid, text: name(room, pid) + " 抽取 1 張" };
        return room.setTimer(Math.max(10, UNO.turn / 2) * 1000, "p_turn");
      }
      if (a === "pass") {
        if (!ms.drawn) fail("請先抽取 1 張牌");
        ms.last = { by: pid, text: name(room, pid) + " 抽牌後跳過" };
        return this.advance(room, pid, 1);
      }
      fail("無效的操作");
    },
    takePending: function (room, pid, why) {
      var ms = room.ms, n = ms.pending, got = this.draw(ms, pid, n).length;
      ms.pending = 0;
      ms.last = { by: pid, text: name(room, pid) + why + " 抽取 " + got + " 張，跳過本回合" };
      room.addLog(ms.last.text);
      return this.advance(room, pid, 1);
    },
    points: function (c) { return /^\d$/.test(c.v) ? Number(c.v) : c.c === "w" ? 50 : 20; },
    roundOver: function (room, pid, text) {
      var ms = room.ms, self = this, pts = 0;
      ms.order.forEach(function (id) { ms.hands[id].forEach(function (c) { pts += self.points(c); }); });
      room.scores[pid] = (room.scores[pid] || 0) + pts;
      ms.roundWin = { pid: pid, pts: pts };
      ms.last = { by: pid, text: text };
      ms.step = "roundEnd";
      ms.risk = null;
      room.addLog(text + "，手牌已出完" + name(room, pid) + " 贏得第 " + ms.round + " 局，得 " + pts + " 分");
      if (ms.round >= ms.rounds) return finish(room, ms.rounds > 1 ? "全部 " + ms.rounds + " 局結束" : name(room, pid) + " 最先出完手牌，獲勝");
      room.setTimer(UNO.roundEnd * 1000, "p_next");
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_turn" && ms.step === "play" && ms.pending) return this.takePending(room, ms.turn, " 時間到，");
      if (kind === "p_turn" && ms.step === "play") {
        var p = ms.turn;
        if (!ms.drawn) this.draw(ms, p, 1);
        ms.last = { by: p, text: name(room, p) + " 時間到，" + (ms.drawn ? "跳過" : "抽取 1 張，輪到下一位") };
        room.addLog(ms.last.text);
        return this.advance(room, p, 1);
      }
      if (kind === "p_next" && ms.step === "roundEnd") return this.newRound(room);
    },
    view: function (room, pid) {
      var ms = room.ms, self = this, counts = {};
      ms.order.forEach(function (id) { counts[id] = ms.hands[id].length; });
      var order = { r: 0, y: 1, g: 2, b: 3, w: 4 }, rank = function (v) { return /^\d$/.test(v) ? Number(v) : { skip: 10, rev: 11, d2: 12, wild: 13, w4: 14 }[v]; };
      var hand = (ms.hands[pid] || []).slice().sort(function (x, y) { return order[x.c] - order[y.c] || rank(x.v) - rank(y.v); });
      var mine = ms.step === "play" && pid === ms.turn;
      var rev = ms.step === "roundEnd" || room.status === "ended";
      return {
        kind: "uno", step: ms.step, order: ms.order, turn: ms.turn, dir: ms.dir, top: this.top(ms), color: ms.color,
        hand: hand, counts: counts, deckCount: ms.deck.length, round: ms.round, rounds: ms.rounds,
        canPlay: mine ? hand.filter(function (c) { return (!ms.drawn || c.id === ms.drawn) && self.playable(ms, c); }).map(function (c) { return c.id; }) : [],
        drawn: mine ? ms.drawn : null, pending: ms.pending || 0, stack: !!ms.stack, risk: ms.risk, saidUno: !!ms.uno[pid], last: ms.last, roundWin: ms.roundWin,
        hands: rev ? ms.hands : null,
        progress: "第 " + ms.round + " / " + ms.rounds + " 局",
      };
    },
  };

  // ═════════ Emoji 猜歌 ═════════
  // 出題者從三首歌挑一首，只能用表情符號寫提示；其他人打歌名猜。40 秒後還沒猜到的人可以改用四選一（分數減半）。
  var EM = { choose: 15, clue: 45, guess: 60, rescue: 40, maxEmoji: 8, giverPts: 60 };
  function emojiCheck(t) {
    var s = String(t || "").replace(/\s+/g, "");
    if (!s) return { ok: false, n: 0 };
    var rest = s.replace(/[0-9#*]️?⃣/gu, "").replace(/\p{Extended_Pictographic}|\p{Regional_Indicator}|[\u{1F3FB}-\u{1F3FF}‍️︎]/gu, "");
    var n;
    try { n = Array.from(new Intl.Segmenter("zh", { granularity: "grapheme" }).segment(s)).length; }
    catch (e) { n = Array.from(s.replace(/[‍️︎\u{1F3FB}-\u{1F3FF}]/gu, "")).length; }
    return { ok: !rest, n: n };
  }
  function songMatch(t, s) { return [s.title].concat(s.alts || []).some(function (w) { return sameWord(t, w); }); }
  Room.modes.emoji = {
    name: "Emoji 猜歌", minPlayers: 2, needsSongs: true, songLists: ["pool"],
    start: function (room) {
      var ms = room.ms;
      var withClip = room.songs.filter(function (s) { return s.preview; });
      ms.pool = shuffle(withClip.length >= 12 ? withClip : room.songs.slice()).map(function (s) { return s.id; });
      if (ms.pool.length < 6) fail("歌太少，請在房間設定中多選一些主題或歌手");
      ms.used = {};
      ms.per = Math.max(1, Math.min(3, Number(room.settings.questions) || 1));
      ms.total = ms.per * room.players.length;
      ms.done = 0; ms.turn = -1;
      shuffle(room.players);
      room.addLog("Emoji 猜歌開始。每人出題 " + ms.per + " 次，提示只能用表情符號");
      bannerOf(room, "Emoji 猜歌", "出題者只能用表情符號形容歌名，其他玩家猜歌。");
      this.next(room);
    },
    later: function (room, kind, n) { var ms = room.ms; if (kind === "rescue" && ms.done === n && ms.step === "guess") ms.rescueOpen = true; },
    pickOptions: function (room, n) {
      var ms = room.ms, out = [];
      var free = ms.pool.filter(function (id) { return !ms.used[id]; });
      if (free.length < n) { ms.used = {}; free = ms.pool.slice(); }
      var easy = free.filter(function (id) { var s = songById(room, id); return s && Number(s.difficulty) === 1; });
      shuffle(easy.length >= n ? easy : free).slice(0, n).forEach(function (id) { ms.used[id] = 1; out.push(id); });
      return out;
    },
    next: function (room) {
      var ms = room.ms;
      if (ms.done >= ms.total) return finish(room, "所有題目已猜完");
      ms.turn = (ms.turn + 1) % room.players.length;
      ms.giver = room.players[ms.turn].id;
      ms.done++;
      room.qIdx = ms.done;
      ms.options = this.pickOptions(room, 3);
      ms.song = null; ms.clue = ""; ms.solved = {}; ms.feed = []; ms.close = {}; ms.optUsed = {}; ms.optWrong = {};
      ms.rescueOpen = false; ms.ansClip = null;
      ms.step = "choose";
      room.addLog("輪到 " + name(room, ms.giver) + " 出題");
      room.setTimer(EM.choose * 1000, "p_choose");
    },
    begin: function (room, i) {
      var ms = room.ms;
      ms.song = ms.options[i] || ms.options[0];
      ms.step = "clue";
      room.setTimer(EM.clue * 1000, "p_clue");
    },
    act: function (room, pid, a, d) {
      var ms = room.ms, s = ms.song ? songById(room, ms.song) : null;
      if (a === "pick") {
        if (ms.step !== "choose" || pid !== ms.giver) fail("目前不是你選歌的階段");
        return this.begin(room, Math.floor(Number(d.i)) || 0);
      }
      if (a === "clue") {
        if (ms.step !== "clue" || pid !== ms.giver) fail("目前不是你寫提示的階段");
        var raw = String(d.text || "").replace(/\s+/g, "");
        var chk = emojiCheck(raw);
        if (!chk.ok) fail("提示只能用表情符號，不能包含文字或數字");
        if (chk.n > EM.maxEmoji) fail("最多 " + EM.maxEmoji + " 個表情符號");
        ms.clue = raw;
        ms.step = "guess";
        ms.guessStart = room.now();
        room.later(EM.rescue * 1000, "rescue", ms.done);
        ms.rescue = titleOptions(room, s, 4);
        room.addLog(name(room, pid) + " 的提示：" + raw);
        return room.setTimer(EM.guess * 1000, "p_guess");
      }
      if (a === "guess" || a === "opt") {
        if (ms.step !== "guess") fail("目前無法猜題");
        if (pid === ms.giver) fail("出題者不能猜題");
        if (ms.solved[pid]) fail("你已猜對");
        var left = Math.max(0, ms.guessStart + EM.guess * 1000 - room.now());
        var pts = Math.max(50, Math.round(50 + 250 * left / (EM.guess * 1000)));
        if (a === "opt") {
          if (!ms.rescueOpen) fail("40 秒後才會出現選項");
          if (ms.optUsed[pid]) fail("選項只能選擇一次");
          ms.optUsed[pid] = true;
          if (d.id !== s.id) { ms.optWrong[pid] = true; return; }
          pts = Math.round(pts / 2);
        } else {
          var t = cleanText(d.text, 40);
          if (!t) fail("請輸入歌名");
          if (!songMatch(t, s)) {
            var near = closeTo(t, s.title);
            if (near) ms.close[pid] = t;
            ms.feed.push({ pid: pid, text: t, near: near });
            if (ms.feed.length > 40) ms.feed.shift();
            return;
          }
        }
        ms.solved[pid] = pts;
        addScore(room, pid, pts);
        addScore(room, ms.giver, EM.giverPts);
        ms.feed.push({ pid: pid, ok: true });
        room.addLog(name(room, pid) + " 猜對了 +" + pts);
        var waiting = room.players.filter(function (p) { return p.id !== ms.giver && p.connected !== false && !ms.solved[p.id]; });
        if (!waiting.length) this.reveal(room);
        return;
      }
      if (a === "skip") {
        if (pid !== ms.giver || (ms.step !== "guess" && ms.step !== "clue")) fail("目前無法放棄");
        return this.reveal(room);
      }
      fail("無效的操作");
    },
    reveal: function (room) {
      var ms = room.ms, s = songById(room, ms.song);
      ms.step = "reveal";
      ms.ansClip = s ? clipOf(room, s, 7, 3, 800) : null;
      room.addLog("答案是〈" + (s ? s.title : "?") + "〉，" + Object.keys(ms.solved).length + " 人猜對");
      room.setTimer((ms.ansClip ? ANS_SEC : 6) * 1000, "p_next");
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_choose" && ms.step === "choose") return this.begin(room, 0);
      if (kind === "p_clue" && ms.step === "clue") { room.addLog(name(room, ms.giver) + " 未寫提示，直接公布答案"); return this.reveal(room); }
      if (kind === "p_guess" && ms.step === "guess") return this.reveal(room);
      if (kind === "p_next" && ms.step === "reveal") return this.next(room);
    },
    view: function (room, pid) {
      var ms = room.ms, giver = pid === ms.giver, rev = ms.step === "reveal" || room.status === "ended";
      var s = ms.song ? songById(room, ms.song) : null;
      var showSong = s && (giver || rev || ms.solved[pid]);
      return {
        kind: "emoji", step: ms.step, giver: ms.giver, done: ms.done, total: ms.total,
        options: giver && ms.step === "choose" ? ms.options.map(function (id) { var x = songById(room, id); return { title: x.title, artist: x.artist }; }) : null,
        song: showSong ? songBrief(s) : null, clue: ms.clue,
        solved: Object.keys(ms.solved), myPts: ms.solved[pid] || null,
        feed: ms.feed.slice(-20).map(function (f) { return { pid: f.pid, ok: !!f.ok, near: !!f.near, text: f.ok ? null : f.near && f.pid !== pid ? null : f.text }; }),
        myClose: ms.close[pid] || null,
        rescue: ms.step === "guess" && ms.rescueOpen && !giver && !ms.solved[pid] && !ms.optUsed[pid] ? ms.rescue : null,
        rescueAt: ms.guessStart ? ms.guessStart + EM.rescue * 1000 : null, optWrong: !!ms.optWrong[pid],
        ansClip: rev ? ms.ansClip || null : null,
        progress: "第 " + ms.done + " / " + ms.total + " 題",
      };
    },
  };

  // ═════════ 音樂快問快答 ═════════
  // 從曲庫自動出四選一的題目，大家同時作答，越快答對分數越高。
  var QZ = { answer: 15, listen: 18 };
  function distinct(list, key) { var seen = {}, out = []; list.forEach(function (x) { var k = key(x); if (k && !seen[k]) { seen[k] = 1; out.push(x); } }); return out; }
  function lyricLines(s) {
    return distinct(String(s.lyricsAll || "").split("\n").map(function (l) { return l.replace(/\s+/g, " ").trim(); }).filter(Boolean), function (l) { return norm(l); });
  }
  function cjkCount(l) { return (l.match(/[㐀-鿿]/g) || []).length; }
  Room.modes.quiz = {
    name: "音樂快問快答", minPlayers: 1, needsSongs: true,
    start: function (room) {
      var ms = room.ms;
      if (room.songs.length < 12) fail("歌太少，請在房間設定中多選一些主題或歌手");
      ms.total = Math.max(5, Math.min(30, Number(room.settings.questions) || 10));
      ms.done = 0; ms.used = {}; ms.streak = {};
      ms.lyricWant = shuffle(room.songs.filter(function (s) { return s.cat === "zh" || s.cat === "en" || s.cat === "tw" || s.cat === "yue"; })).slice(0, 20).map(function (s) { return s.id; });
      room.players.forEach(function (p) { room.scores[p.id] = 0; });
      room.addLog("音樂快問快答開始。共 " + ms.total + " 題");
      bannerOf(room, "音樂快問快答", "四選一，越快答對分數越高。");
      this.next(room);
    },
    freeSongs: function (room, test) {
      var ms = room.ms;
      return shuffle(room.songs.filter(function (s) { return !ms.used[s.id] && test(s); }));
    },
    artistOpts: function (room, s) {
      var others = distinct(shuffle(room.songs.filter(function (x) { return x.artist !== s.artist && x.cat === s.cat && norm(x.artist).indexOf(norm(s.artist)) < 0 && norm(s.artist).indexOf(norm(x.artist)) < 0; })), function (x) { return norm(x.artist); });
      if (others.length < 3) return null;
      return shuffle([s.artist].concat(others.slice(0, 3).map(function (x) { return x.artist; })));
    },
    titleOpts: function (room, s) {
      var others = distinct(shuffle(room.songs.filter(function (x) { return x.artist !== s.artist && x.cat === s.cat && norm(x.title) !== norm(s.title); })), function (x) { return norm(x.title); });
      if (others.length < 3) return null;
      return shuffle([s.title].concat(others.slice(0, 3).map(function (x) { return x.title; })));
    },
    make: {
      artist: function (room) {
        var s = this.freeSongs(room, function (x) { return x.artist; })[0], o = s && this.artistOpts(room, s);
        return o && { type: "artist", song: s, text: "〈" + s.title + "〉是誰唱的？", options: o, answer: o.indexOf(s.artist) };
      },
      song: function (room) {
        var s = this.freeSongs(room, function (x) { return x.artist; })[0], o = s && this.titleOpts(room, s);
        return o && { type: "song", song: s, text: "哪一首是「" + s.artist + "」唱的？", options: o, answer: o.indexOf(s.title) };
      },
      year: function (room) {
        var s = this.freeSongs(room, function (x) { return x.year > 1900; })[0];
        if (!s) return null;
        var offs = shuffle([-8, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 8]), ys = [s.year];
        offs.forEach(function (o) { var y = s.year + o; if (ys.length < 4 && y <= 2026 && y > 1900 && ys.every(function (z) { return Math.abs(z - y) >= 2; })) ys.push(y); });
        if (ys.length < 4) return null;
        ys.sort(function (a, b) { return a - b; });
        var o = ys.map(String);
        return { type: "year", song: s, text: "〈" + s.title + "〉（" + s.artist + "）是哪一年發行的？", options: o, answer: o.indexOf(String(s.year)) };
      },
      src: function (room) {
        var srcName = function (x) { return String(x.src || "").split(":")[1] || ""; };
        var s = this.freeSongs(room, function (x) { return srcName(x); })[0];
        if (!s) return null;
        var mine = srcName(s);
        var others = distinct(shuffle(room.songs.filter(function (x) { return srcName(x) && norm(srcName(x)) !== norm(mine); })), function (x) { return norm(srcName(x)); });
        if (others.length < 3) return null;
        var o = shuffle([mine].concat(others.slice(0, 3).map(srcName)));
        return { type: "src", song: s, text: "〈" + s.title + "〉是哪一部作品的歌？", options: o, answer: o.indexOf(mine) };
      },
      listen: function (room) {
        var s = this.freeSongs(room, function (x) { return x.preview && x.artist; })[0], o = s && this.artistOpts(room, s);
        if (!o) return null;
        return { type: "listen", song: s, text: "聽聽看，這首是誰唱的？", options: o, answer: o.indexOf(s.artist), clip: clipOf(room, s, 8, 0, 2500) };
      },
      lyric: function (room) {
        var list = this.freeSongs(room, function (x) { return x.lyricsAll && (x.cat === "zh" || x.cat === "en" || x.cat === "tw" || x.cat === "yue"); });
        for (var k = 0; k < list.length; k++) {
          var s = list[k], tn = norm(s.title);
          var lines = lyricLines(s).filter(function (l) {
            if (tn && norm(l).indexOf(tn) >= 0) return false;
            return s.cat === "en" ? l.split(" ").length >= 5 && l.split(" ").length <= 14 : cjkCount(l) >= 7 && cjkCount(l) <= 22;
          });
          var o = lines.length && this.titleOpts(room, s);
          if (o) return { type: "lyric", song: s, text: "「" + pick(lines) + "」出自哪一首歌？", options: o, answer: o.indexOf(s.title) };
        }
        return null;
      },
    },
    next: function (room) {
      var ms = room.ms;
      if (ms.done >= ms.total) return finish(room, "快問快答結束");
      var types = shuffle(["artist", "artist", "song", "year", "year", "src", "listen", "listen", "lyric", "lyric"]), q = null;
      for (var k = 0; k < types.length && !q; k++) q = this.make[types[k]].call(this, room);
      if (!q) return finish(room, ms.done ? "題目已用完" : "無法出題，請在房間設定中多選一些主題或歌手");
      ms.used[q.song.id] = 1;
      ms.done++;
      room.qIdx = ms.done;
      ms.q = { type: q.type, sid: q.song.id, text: q.text, options: q.options, answer: q.answer, clip: q.clip || null };
      ms.answers = {}; ms.results = null; ms.ansClip = null;
      ms.openAt = q.clip ? q.clip.at : room.now() + 800;
      ms.window = (q.clip ? QZ.listen : QZ.answer) * 1000;
      ms.step = "answer";
      room.setTimer(ms.openAt - room.now() + ms.window, "p_ans", ms.openAt);
      room.openGate();
    },
    clipStep: function (room) {
      var ms = room.ms, self = this;
      if (ms.step !== "answer" || !ms.q || !ms.q.clip) return null;
      return { sid: ms.q.sid, clip: ms.q.clip, locked: !!Object.keys(ms.answers || {}).length, move: function (d) { ms.openAt += d; }, swap: function () { ms.done--; self.next(room); } };
    },
    act: function (room, pid, a, d) {
      var ms = room.ms;
      if (a !== "ans") fail("無效的操作");
      if (ms.step !== "answer") fail("本題已結束");
      if (room.now() < ms.openAt) fail("題目出現後才能作答");
      if (ms.answers[pid]) fail("每題只能選擇一次");
      var i = Math.floor(Number(d.i));
      if (!(i >= 0 && i < ms.q.options.length)) fail("沒有這個選項");
      ms.answers[pid] = { i: i, t: room.now() - ms.openAt };
      var waiting = room.players.filter(function (p) { return p.connected !== false && !ms.answers[p.id]; });
      if (!waiting.length) this.reveal(room);
    },
    reveal: function (room) {
      var ms = room.ms, q = ms.q, last = ms.done === ms.total, results = [];
      room.players.forEach(function (p) {
        var a = ms.answers[p.id], ok = !!a && a.i === q.answer, pts = 0;
        if (ok) {
          pts = Math.round(500 + 500 * Math.max(0, 1 - a.t / ms.window)) + Math.min(300, 100 * (ms.streak[p.id] || 0));
          if (last) pts *= 2;
          addScore(room, p.id, pts);
          ms.streak[p.id] = (ms.streak[p.id] || 0) + 1;
        } else ms.streak[p.id] = 0;
        results.push({ pid: p.id, i: a ? a.i : null, ok: ok, pts: pts, sec: a ? Math.round(a.t / 100) / 10 : null });
      });
      ms.results = results;
      ms.step = "reveal";
      var s = songById(room, q.sid);
      ms.ansClip = s ? clipOf(room, s, 6, 3, 800) : null;
      room.addLog("第 " + ms.done + " 題答案：" + q.options[q.answer]);
      room.setTimer((ms.ansClip ? ANS_SEC - 2 : 5) * 1000, "p_next");
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_ans" && ms.step === "answer") return this.reveal(room);
      if (kind === "p_next" && ms.step === "reveal") return this.next(room);
    },
    view: function (room, pid) {
      var ms = room.ms, q = ms.q || {}, rev = ms.step === "reveal" || room.status === "ended", s = q.sid ? songById(room, q.sid) : null;
      return {
        kind: "quiz", step: ms.step, done: ms.done, total: ms.total, type: q.type, text: q.text, options: q.options,
        openAt: ms.openAt, playClip: ms.step === "answer" ? q.clip : null,
        mine: ms.answers && ms.answers[pid] ? ms.answers[pid].i : null, answered: Object.keys(ms.answers || {}).length,
        answer: rev ? q.answer : null, results: rev ? ms.results : null, song: rev && s ? songBrief(s) : null,
        ansClip: rev ? ms.ansClip || null : null,
        progress: "第 " + ms.done + " / " + ms.total + " 題",
      };
    },
  };

  // ═════════ 歌詞填空 ═════════
  // 從真正的歌詞挑一句挖掉幾個字，大家打出缺的字。只出華語和英文歌。10 秒後提示第一個字，最後 5 秒出現四個選項（分數減半，每人只能選一次，選錯仍可輸入）。
  // 歌詞邊玩邊查：手上隨時留著「剩下的題數＋spare」首還能出的歌，有的沒有歌詞就換別首補上
  var FL = { answer: 25, hint: 10, opt: 20, wait: 1.5, maxWait: 30, spare: 8 };
  Room.modes.fill = {
    name: "歌詞填空", minPlayers: 1, needsSongs: true, songLists: ["cands"],
    start: function (room) {
      var ms = room.ms;
      var cands = shuffle(room.songs.filter(function (s) { return s.cat === "zh" || s.cat === "en"; }));
      if (cands.length < 5) fail("歌詞填空只出華語和英文歌，請在房間設定中將語言選為華語或英文");
      ms.cands = cands.map(function (s) { return s.id; });
      cands.forEach(function (s) { s.lyricsBad = 0; s.lyricsAt = 0; }); // 上一局連不上的，這一局重新查
      ms.total = Math.max(5, Math.min(20, Number(room.settings.questions) || 10));
      ms.want = 0; ms.done = 0; ms.used = {}; ms.waited = 0;
      this.stock(room);
      room.players.forEach(function (p) { room.scores[p.id] = 0; });
      ms.step = "loading";
      room.addLog("歌詞填空開始。共 " + ms.total + " 題，正在準備歌詞…");
      bannerOf(room, "歌詞填空", "依照歌詞，輸入被挖空的字。");
      room.setTimer(FL.wait * 1000, "p_wait");
    },
    later: function (room, kind, n) { var ms = room.ms; if (ms.done !== n || ms.step !== "answer") return; if (kind === "hint") ms.hint = true; if (kind === "opts" && ms.opts) ms.optOpen = true; },
    // 還能出題的歌：有歌詞，或正在查。查過沒有歌詞、連不上三次的不算。每查完一首歌，host.js 會再叫一次
    stock: function (room) {
      var ms = room.ms, need = ms.total - ms.done + FL.spare, live = [], byId = {};
      room.songs.forEach(function (s) { byId[s.id] = s; });
      for (var k = 0; k < ms.cands.length && (k < ms.want || live.length < need); k++) {
        var s = byId[ms.cands[k]];
        if (s && !ms.used[s.id] && (s.lyricsAll || !(s.lyricsNo || s.lyricsBad >= 3))) live.push(s.id);
      }
      ms.want = Math.max(ms.want, k);
      ms.lyricWant = live;
      return live.length;
    },
    level: function (ms) { var r = ms.done / ms.total; return r < 0.3 ? 2 : r < 0.7 ? 3 : 4; },
    makeQ: function (s, level) {
      var lines = lyricLines(s), en = s.cat === "en", tn = norm(s.title), idxs = [];
      lines.forEach(function (l, i) {
        if (en) { var w = l.split(" ").length; if (w >= 5 && w <= 14) idxs.push(i); }
        else if (cjkCount(l) >= 7 && cjkCount(l) <= 24 && cjkCount(l) / Array.from(l.replace(/\s/g, "")).length >= 0.8) idxs.push(i);
      });
      if (!idxs.length) return null;
      var li = pick(idxs.filter(function (i) { return i > 0; }).length ? idxs.filter(function (i) { return i > 0; }) : idxs), line = lines[li];
      if (en) {
        var words = line.split(" "), L = level <= 2 ? 1 : 2, okIdx = [];
        for (var i = 0; i + L <= words.length; i++) {
          var good = true;
          for (var j = i; j < i + L; j++) if (!/[a-z]{3,}/i.test(words[j])) good = false;
          if (good) okIdx.push(i);
        }
        if (!okIdx.length) return null;
        var st = pick(okIdx), ans = words.slice(st, st + L).join(" ");
        var shown = words.map(function (w, k) { return k >= st && k < st + L ? w.replace(/[a-z0-9']/gi, "_") : w; }).join(" ");
        return { sid: s.id, prev: lines[li - 1] || "", shown: shown, answer: ans.replace(/^[^a-z0-9']+|[^a-z0-9']+$/gi, ""), line: line, en: true, n: L };
      }
      var chars = Array.from(line), runs = [], cur = [];
      chars.forEach(function (c, k) { if (/[㐀-鿿]/.test(c)) cur.push(k); else { if (cur.length) runs.push(cur); cur = []; } });
      if (cur.length) runs.push(cur);
      var L2 = level, starts = [];
      runs.forEach(function (r) { for (var i = 0; i + L2 <= r.length; i++) starts.push(r[i]); });
      if (!starts.length) { L2 = 2; runs.forEach(function (r) { for (var i = 0; i + L2 <= r.length; i++) starts.push(r[i]); }); }
      if (!starts.length) return null;
      var st2 = pick(starts), ans2 = chars.slice(st2, st2 + L2).join("");
      var shown2 = chars.map(function (c, k) { return k >= st2 && k < st2 + L2 ? "＿" : c; }).join("");
      return { sid: s.id, prev: lines[li - 1] || "", shown: shown2, answer: ans2, line: line, en: false, n: L2 };
    },
    // 四個選項：字數相同、第一個字也相同（不然配上「第一個字」的提示就等於公布答案），從同一首歌、句子裡同樣的位置優先挑
    makeOpts: function (room, q) {
      var ms = room.ms, A = q.answer, key = function (t) { return q.en ? t.toLowerCase().replace(/[^a-z0-9]/g, "") : norm(t); }, seen = {}, pool = [], other = [];
      var f = Array.from(A)[0].toLowerCase(), cap = /^[A-Z]/.test(A), at = q.line.indexOf(A), pos = at <= 0 ? 0 : at + A.length >= q.line.length ? 2 : 1;
      seen[key(A)] = 1;
      var add = function (t, p, same) {
        if (q.en) { t = t.replace(/^[^a-z0-9']+|[^a-z0-9']+$/gi, ""); if (t && !/^I\b/.test(t)) t = (cap ? t.charAt(0).toUpperCase() : t.charAt(0).toLowerCase()) + t.slice(1); }
        var k = key(t); if (!k || seen[k]) return;
        seen[k] = 1;
        (t.charAt(0).toLowerCase() === f ? pool : other).push({ t: t, w: (same ? 2 : 0) + (p === pos ? 1 : 0) + Math.random() });
      };
      ms.cands.forEach(function (id) {
        var s = songById(room, id); if (!s || !s.lyricsAll || (s.cat === "en") !== q.en) return;
        lyricLines(s).forEach(function (l) {
          if (q.en) {
            var w = l.split(" ");
            for (var i = 0; i + q.n <= w.length; i++) if (w.slice(i, i + q.n).every(function (x) { return /[a-z]{3,}/i.test(x); })) add(w.slice(i, i + q.n).join(" "), i === 0 ? 0 : i + q.n === w.length ? 2 : 1, id === q.sid);
          } else (l.match(/[㐀-鿿]+/g) || []).forEach(function (r) { var c = Array.from(r); for (var i = 0; i + q.n <= c.length; i++) add(c.slice(i, i + q.n).join(""), i === 0 ? 0 : i + q.n === c.length ? 2 : 1, id === q.sid); });
        });
      });
      var by = function (a, b) { return b.w - a.w; }, out = pool.sort(by).slice(0, 3).map(function (x) { return x.t; });
      other.sort(by);
      // 同一個字開頭的不夠：接上別句的後半段；英文單字就直接用別的字
      for (var i = 0; i < other.length && out.length < 3; i++) {
        var t = other[i].t, m = q.en ? (q.n > 1 ? A.split(" ")[0] + " " + t.split(" ").slice(1).join(" ") : t) : Array.from(A)[0] + Array.from(t).slice(1).join("");
        if (q.en && q.n === 1 ? out.indexOf(m) < 0 : !seen[key(m)]) { seen[key(m)] = 1; out.push(m); }
      }
      return out.length < 3 ? null : shuffle(out.concat([A]));
    },
    next: function (room) {
      var ms = room.ms;
      if (ms.done >= ms.total) return finish(room, "歌詞填空結束");
      var q = null, level = this.level(ms);
      for (var k = 0; k < ms.want && !q; k++) {
        var id = ms.cands[k];
        if (ms.used[id]) continue;
        var s = songById(room, id);
        if (!s || !s.lyricsAll) continue;
        ms.used[id] = 1;
        q = this.makeQ(s, level); // 沒有適合挖空的句子就換下一首
      }
      if (!q) {
        var left = this.stock(room), bad = room.songs.some(function (s) { return s.lyricsBad; });
        ms.waited += FL.wait;
        if (!left || ms.waited > FL.maxWait) {
          ms.why = bad ? (ms.done ? "歌詞資料庫連不上，提早結束" : "歌詞資料庫連不上，請稍後再試") : ms.done ? "這些歌的歌詞都出完了，提早結束" : "找不到這些歌的歌詞，請更換主題後再試";
          return finish(room, ms.why);
        }
        ms.step = "loading";
        return room.setTimer(FL.wait * 1000, "p_wait");
      }
      ms.waited = 0;
      ms.q = q;
      ms.done++;
      room.qIdx = ms.done;
      ms.solved = {}; ms.tries = {}; ms.hint = false; ms.ansClip = null; ms.first = null;
      ms.opts = this.makeOpts(room, q); ms.optOpen = false; ms.optWrong = {};
      this.stock(room);
      ms.openAt = room.now();
      ms.step = "answer";
      room.later(FL.hint * 1000, "hint", ms.done);
      room.later(FL.opt * 1000, "opts", ms.done);
      room.setTimer(FL.answer * 1000, "p_ans");
    },
    same: function (q, t) {
      if (q.en) return t.toLowerCase().replace(/[^a-z0-9]/g, "") === q.answer.toLowerCase().replace(/[^a-z0-9]/g, "");
      var conv = typeof window !== "undefined" && window.MK_S2T;
      if (conv) { try { t = conv(t); } catch (e) {} }
      return norm(t) === norm(q.answer);
    },
    act: function (room, pid, a, d) {
      var ms = room.ms;
      if (a !== "fill" && a !== "opt") fail("無效的操作");
      if (ms.step !== "answer") fail("本題已結束");
      if (ms.solved[pid]) fail("你已答對");
      if (a === "opt") {
        if (!ms.optOpen) fail("最後 5 秒才會出現選項");
        if (ms.optWrong[pid]) fail("選項只能選擇一次");
        var i = Math.floor(Number(d.i));
        if (!(i >= 0 && i < ms.opts.length)) fail("沒有這個選項");
        if (ms.opts[i] !== ms.q.answer) { ms.optWrong[pid] = true; return; }
      } else {
        var t = cleanText(d.text, 40);
        if (!t) fail("請輸入缺少的字");
        if (!this.same(ms.q, t)) { ms.tries[pid] = (ms.tries[pid] || 0) + 1; return; }
      }
      var left = Math.max(0, ms.openAt + FL.answer * 1000 - room.now());
      var pts = 100 + Math.round(400 * left / (FL.answer * 1000)) + (ms.first ? 0 : 100);
      if (a === "opt") pts = Math.round(pts / 2); // 用選項答對，分數減半
      if (!ms.first) ms.first = pid;
      ms.solved[pid] = pts;
      addScore(room, pid, pts);
      room.addLog(name(room, pid) + " 答對了 +" + pts);
      var waiting = room.players.filter(function (p) { return p.connected !== false && !ms.solved[p.id]; });
      if (!waiting.length) this.reveal(room);
    },
    reveal: function (room) {
      var ms = room.ms, s = songById(room, ms.q.sid);
      ms.step = "reveal";
      ms.ansClip = s ? clipOf(room, s, 7, 3, 800) : null;
      room.addLog("答案是「" + ms.q.answer + "」");
      room.setTimer((ms.ansClip ? ANS_SEC - 2 : 5) * 1000, "p_next");
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_wait" && ms.step === "loading") return this.next(room);
      if (kind === "p_ans" && ms.step === "answer") return this.reveal(room);
      if (kind === "p_next" && ms.step === "reveal") return this.next(room);
    },
    view: function (room, pid) {
      var ms = room.ms, q = ms.q, rev = ms.step === "reveal" || room.status === "ended", s = q ? songById(room, q.sid) : null;
      return {
        kind: "fill", step: ms.step, done: ms.done, total: ms.total, slow: ms.step === "loading" && ms.waited > 9, why: room.status === "ended" ? ms.why || "" : "",
        title: s ? s.title : "", artist: s ? s.artist : "", prev: q ? q.prev : "", shown: q && ms.step !== "loading" ? q.shown : "", n: q ? q.n : 0, en: q ? q.en : false,
        hint: q && (ms.hint || rev) ? Array.from(q.answer)[0] : null,
        answer: rev && q ? q.answer : null, line: rev && q ? q.line : null,
        solved: Object.keys(ms.solved || {}), myPts: (ms.solved || {})[pid] || null, myTries: (ms.tries || {})[pid] || 0,
        opts: ms.step === "answer" && ms.optOpen && !ms.solved[pid] && !ms.optWrong[pid] ? ms.opts : null, optSoon: !!(ms.opts && ms.hint && !ms.optOpen), optWrong: !!(ms.optWrong || {})[pid],
        ansClip: rev ? ms.ansClip || null : null,
        progress: "第 " + ms.done + " / " + ms.total + " 題",
      };
    },
  };

  // ═════════ 音樂賓果 ═════════
  // 這局挑 30 首歌，每人一張 4×4 的卡（16 首，各人不同）。一首一首放片段但不顯示歌名，卡上有就點那格。
  // 點錯的格子鎖住一首歌的時間。先連成指定條數的線（或全滿）的人贏。
  // 有人賓果時不會馬上結束：這首歌照常播完、公布歌名（多停兩秒），再公布贏家。同一首歌賓果的人一起比
  var BG = { listen: 15, reveal: 3, last: 5, size: 4, pool: 30 };
  Room.modes.bingo = {
    name: "音樂賓果", minPlayers: 1, needsSongs: true,
    start: function (room) {
      var ms = room.ms;
      var pool = distinct(shuffle(room.songs.filter(function (s) { return s.preview; })), function (s) { return norm(s.title); }).slice(0, BG.pool);
      if (pool.length < 20) fail("有原曲片段的歌太少（至少 20 首），請在房間設定中多選一些主題或歌手");
      ms.pool = pool.map(function (s) { return s.id; });
      ms.need = [1, 2, 10].indexOf(Number(room.settings.questions)) >= 0 ? Number(room.settings.questions) : 1;
      ms.cards = {}; ms.marks = {}; ms.locks = {}; ms.wrong = {};
      // 道具牌：換歌卡（把已經放過、沒圈到的歌換成一首還沒放的歌），每人限用次數由房主設定
      var sw = room.settings.bingoSwaps;
      ms.swapMax = [0, 1, 2, 3].indexOf(sw) >= 0 ? sw : 2;
      ms.swaps = {}; ms.fresh = {};
      room.players.forEach(function (p) {
        ms.cards[p.id] = shuffle(ms.pool.slice()).slice(0, BG.size * BG.size);
        ms.marks[p.id] = {}; ms.locks[p.id] = {}; ms.swaps[p.id] = ms.swapMax;
        room.scores[p.id] = 0;
      });
      ms.calls = shuffle(ms.pool.slice());
      ms.ci = -1;
      room.addLog("音樂賓果開始。" + (ms.need === 10 ? "整張卡圈滿" : "最先連成 " + ms.need + " 條線") + "的玩家獲勝" + (ms.swapMax ? "；每人有 " + ms.swapMax + " 張換歌卡" : ""));
      bannerOf(room, "音樂賓果", "聽出是哪首歌後，若你的卡上有這首歌，就點選那一格。");
      this.next(room);
    },
    lines: function (marks) {
      var n = BG.size, c = 0, i, j, ok;
      for (i = 0; i < n; i++) { ok = true; for (j = 0; j < n; j++) if (!marks[i * n + j]) ok = false; if (ok) c++; }
      for (j = 0; j < n; j++) { ok = true; for (i = 0; i < n; i++) if (!marks[i * n + j]) ok = false; if (ok) c++; }
      ok = true; for (i = 0; i < n; i++) if (!marks[i * n + i]) ok = false; if (ok) c++;
      ok = true; for (i = 0; i < n; i++) if (!marks[i * n + (n - 1 - i)]) ok = false; if (ok) c++;
      return c;
    },
    // 已經賓果的人
    done: function (room) { var ms = room.ms, self = this; return room.players.filter(function (p) { return ms.marks[p.id] && self.lines(ms.marks[p.id]) >= ms.need; }).map(function (p) { return p.id; }); },
    // 「聽牌中」那一條只在公布歌名時更新：播歌的時候突然出現或消失，整張卡會跳動，容易點錯格
    tension: function (room) {
      var ms = room.ms, self = this, P = room.players.map(function (p) { var m = ms.marks[p.id] || {}; return { n: Object.keys(m).length, l: self.lines(m) }; });
      var most = Math.max.apply(null, P.map(function (x) { return x.n; }));
      if (ms.need === 10) return most >= 14 ? "已有玩家只差 " + (16 - most) + " 格" : "";
      if (ms.need === 1) return most >= 3 ? "已有玩家標記至少 3 格" : "";
      return P.some(function (x) { return x.l >= ms.need - 1; }) ? "有玩家只差 1 條線" : ""; // 是誰會列在旁邊
    },
    // 結算：賓果的人裡連線最多的獲勝，一樣多就一起獲勝；歌放完了還沒有人賓果，比連線數，再比圈選的格數
    settle: function (room, text) {
      var ms = room.ms, self = this, won = this.done(room), full = ms.need === 10;
      var L = room.players.filter(function (p) { return ms.cards[p.id]; }).map(function (p) { var m = ms.marks[p.id], l = self.lines(m), n = Object.keys(m).length; return { id: p.id, name: p.name, l: l, n: n, s: l * 100 + (won.indexOf(p.id) >= 0 ? 0 : n) }; });
      L.sort(function (a, b) { return b.s - a.s || b.n - a.n; });
      var tops = L.filter(function (x) { return x.s === L[0].s; });
      ms.final = {
        winners: tops.map(function (x) { return x.name; }), small: tops.length < 2 ? "" : won.length ? "一起獲勝" : "平手",
        rank: L.map(function (x) { return { name: x.name, score: x.s }; }), // 幾條線、圈幾格由結算頁照 prog 寫
      };
      finish(room, text || tops.map(function (x) { return x.name; }).join("、") + (full ? " 整張卡圈滿" : " 連成 " + tops[0].l + " 條線") + "，獲勝");
      room.winnerId = tops[0].id;
      ms.wins = won.length ? tops.map(function (x) { return x.id; }) : [];
    },
    next: function (room) {
      var ms = room.ms;
      if (this.done(room).length) return this.settle(room);
      ms.ci++;
      if (ms.ci >= ms.calls.length) return this.settle(room, "歌曲已播放完畢，連線最多的玩家獲勝");
      room.qIdx = ms.ci + 1;
      var s = songById(room, ms.calls[ms.ci]);
      ms.cur = { id: s.id, clip: clipOf(room, s, 10, 2, 2000) };
      ms.again = false; ms.mute = {};
      ms.hits = [];
      ms.step = "listen";
      var at = ms.cur.clip ? ms.cur.clip.at : room.now();
      room.setTimer(at - room.now() + BG.listen * 1000, "p_call", at);
      room.openGate();
    },
    clipStep: function (room) {
      var ms = room.ms, self = this;
      if (ms.step !== "listen" || !ms.cur || !ms.cur.clip) return null;
      return { sid: ms.cur.id, clip: ms.cur.clip, move: function () {}, swap: function () { if (self.done(room).length) return self.reveal(room); self.dropSong(room, ms.cur.id); self.next(room); } }; // 已經有人賓果：不換歌，直接公布歌名
    },
    nextSid: function (room) { return this.done(room).length ? null : room.ms.calls[room.ms.ci + 1] || null; },
    // 放不出來的歌：從待播清單拿掉，卡上有這首、還沒圈到的人換成後面才會放的歌
    dropSong: function (room, sid) {
      var ms = room.ms, at = ms.calls.indexOf(sid), now = at === ms.ci, show = ms.ci, used = {};
      if (at < 0) return;
      ms.calls.splice(at, 1);
      if (at <= ms.ci) ms.ci--;
      if (now) { // 正在放的這首不算：點錯的鎖定也一起取消
        ms.wrong = {};
        for (var q in ms.locks) for (var k in ms.locks[q]) if (ms.locks[q][k] >= show) delete ms.locks[q][k];
        ms.swapped = show;
      }
      ms.calls.forEach(function (id) { var x = songById(room, id); if (x) used[norm(x.title)] = 1; });
      for (var p in ms.cards) {
        var card = ms.cards[p], i = card.indexOf(sid);
        if (i < 0 || ms.marks[p][i]) continue;
        var later = ms.calls.slice(ms.ci + 1).filter(function (id) { return card.indexOf(id) < 0; });
        if (!later.length) {
          // 後面沒有新歌了：從歌單再補一首進來
          var more = shuffle(room.songs.filter(function (x) { return x.preview && !room.deadSongs[x.id] && ms.pool.indexOf(x.id) < 0 && !used[norm(x.title)]; }))[0];
          if (!more) continue;
          used[norm(more.title)] = 1;
          ms.pool.push(more.id);
          ms.calls.splice(ms.ci + 2 + Math.floor(Math.random() * Math.max(1, ms.calls.length - ms.ci - 1)), 0, more.id);
          later = [more.id];
        }
        card[i] = pick(later);
        delete ms.locks[p][i];
        ms.fresh[p] = { i: i, ci: show };
      }
    },
    // 這一格的歌已經放過、而且沒圈到（播放中的那首還不算錯過）
    missed: function (room, pid, i) {
      var ms = room.ms, card = ms.cards[pid] || [], at = ms.calls.indexOf(card[i]);
      return !(ms.marks[pid] || {})[i] && at >= 0 && (at < ms.ci || (at === ms.ci && ms.step === "reveal"));
    },
    act: function (room, pid, a, d) {
      var ms = room.ms;
      var card = ms.cards[pid];
      if (!card) fail("你沒有賓果卡");
      // 沒聽到：第一次全部的人一起從頭再聽一次；還是沒聲音，一半的人按了就換一首
      if (a === "again") {
        if (ms.step !== "listen" || !ms.cur.clip) fail("請等待下一首歌");
        if (ms.again) fail("這首歌已重播過");
        if (room.now() < ms.cur.clip.at) fail("歌曲尚未開始播放");
        ms.again = true;
        ms.cur.clip.at = room.now() + 1200;
        room.addLog(name(room, pid) + " 沒聽到，這首歌從頭再播放一次");
        return room.setTimer(1200 + BG.listen * 1000, "p_call", ms.cur.clip.at);
      }
      if (a === "nosound") {
        if (ms.step !== "listen" || !ms.again) fail("請等待下一首歌");
        ms.mute[pid] = 1;
        var on = room.players.filter(function (p) { return p.connected !== false && !p.left; });
        if (on.filter(function (p) { return ms.mute[p.id]; }).length < Math.ceil(on.length / 2)) return;
        if (this.done(room).length) return this.reveal(room); // 已經有人賓果：不用再換一首，直接公布
        room.markDead(ms.cur.id, "vote");
        this.dropSong(room, ms.cur.id);
        return this.next(room);
      }
      var i = Math.floor(Number(d.i));
      if (!(i >= 0 && i < card.length)) fail("沒有這一格");
      if (a === "swap") {
        if (!ms.swapMax) fail("本局沒有道具牌");
        if (!(ms.swaps[pid] > 0)) fail("你的換歌卡已用完");
        if (this.done(room).length) fail("已有玩家賓果，本局即將結束");
        if (!this.missed(room, pid, i)) fail("只能更換已播放過、而你未圈選的歌");
        var later = ms.calls.slice(ms.ci + 1).filter(function (id) { return card.indexOf(id) < 0; });
        if (!later.length) fail("後續已沒有未播放的新歌可以更換");
        var old = songById(room, card[i]);
        card[i] = pick(later);
        delete ms.locks[pid][i];
        ms.swaps[pid]--;
        ms.fresh[pid] = { i: i, ci: ms.ci };
        room.addLog(name(room, pid) + " 使用換歌卡，將〈" + old.title + "〉換掉（剩餘 " + ms.swaps[pid] + " 張）");
        return;
      }
      if (a !== "mark") fail("無效的操作");
      if (ms.step !== "listen") fail("請等待下一首歌");
      if (ms.marks[pid][i]) fail("這格已圈選");
      if (ms.locks[pid][i] != null && ms.locks[pid][i] >= ms.ci) fail("這格已被鎖住，請等待下一首歌");
      if (card[i] !== ms.cur.id) {
        ms.locks[pid][i] = ms.ci + 1;
        ms.wrong[pid] = ms.ci;
        return;
      }
      ms.marks[pid][i] = true;
      ms.hits.push(pid);
      var lines = this.lines(ms.marks[pid]), marked = Object.keys(ms.marks[pid]).length;
      room.scores[pid] = lines * 100 + marked;
      if (lines >= ms.need) room.addLog(name(room, pid) + " 賓果！" + (ms.need === 10 ? "整張卡圈滿" : "連成 " + lines + " 條線") + "，這首歌播完就公布結果");
    },
    reveal: function (room) {
      var ms = room.ms, won = this.done(room).length > 0;
      ms.step = "reveal";
      ms.tense = won ? "" : this.tension(room);
      room.addLog("第 " + (ms.ci + 1) + " 首是〈" + songById(room, ms.cur.id).title + "〉");
      room.setTimer((won ? BG.last : BG.reveal) * 1000, "p_next");
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_call" && ms.step === "listen") return this.reveal(room);
      if (kind === "p_next" && ms.step === "reveal") return this.next(room);
    },
    view: function (room, pid) {
      var ms = room.ms, self = this, card = ms.cards[pid] || [], cur = ms.cur ? songById(room, ms.cur.id) : null, rev = ms.step === "reveal" || room.status === "ended";
      var prog = {};
      room.players.forEach(function (p) { var m = ms.marks[p.id] || {}; prog[p.id] = { marked: Object.keys(m).length, lines: self.lines(m), swaps: (ms.swaps || {})[p.id] || 0, m: Object.keys(m).reduce(function (x, i) { return x | (1 << i); }, 0) }; }); // m：圈了哪幾格（畫小賓果卡用，不含歌名）
      var fr = (ms.fresh || {})[pid];
      return {
        kind: "bingo", step: ms.step, need: ms.need, ci: ms.ci, calls: ms.calls.length,
        card: card.map(function (id, i) { var s = songById(room, id); return { title: s.title, artist: s.artist, on: !!(ms.marks[pid] || {})[i], lock: (ms.locks[pid] || {})[i] != null && ms.locks[pid][i] >= ms.ci, missed: room.status === "playing" && self.missed(room, pid, i), fresh: !!(fr && fr.i === i && ms.ci - fr.ci <= 1) }; }),
        swaps: (ms.swaps || {})[pid] || 0, swapMax: ms.swapMax || 0, canSwap: ms.calls.slice(ms.ci + 1).some(function (id) { return card.indexOf(id) < 0; }),
        playClip: ms.step === "listen" && ms.cur ? ms.cur.clip : null,
        last: rev && cur ? { title: cur.title, artist: cur.artist, onCard: card.indexOf(cur.id) >= 0, hits: ms.hits } : null,
        wrongNow: ms.wrong[pid] === ms.ci, prog: prog,
        bingo: room.status === "playing" ? this.done(room) : ms.wins || [], // 已經賓果的人；結束後是贏家（可能不只一位）
        tense: ms.tense || "", final: room.status === "ended" ? ms.final || null : null,
        again: !!ms.again, mute: Object.keys(ms.mute || {}), swapped: ms.swapped != null && ms.swapped === ms.ci && ms.step === "listen",
        progress: "第 " + (ms.ci + 1) + " / " + ms.calls.length + " 首",
      };
    },
  };

  // ═════════ 騙子酒吧（Liar's Deck）═════════
  // K、Q、A 各 6 張加 2 張鬼牌（人多時加牌）。每輪抽一張桌牌，鬼牌和桌牌是真話、其他是假話。每人 5 張。
  // 輪到你：蓋牌出 1～3 張（宣稱都是桌牌），或對上一個人喊「騙子」。翻開後有假話→說謊的人開槍；全是真話→喊的人開槍。
  // 每人一把六發的槍、只有一發子彈（位置隨機），扣過的次數會累積。中彈出局，最後活下來的人贏。
  // 惡魔牌（選項）：每種牌有一張惡魔牌，當它是桌牌那種時只能單獨出；被翻出來時，除了出牌的人，喊騙子的人和其他還有牌的人都要開槍。
  var LB = { turn: 30, reveal: 4.6, shot: function (n) { return 4.4 + 0.6 * (n - 1); }, hand: 5 }; // 畫面的時間軸在 src/bar/view.js
  var LB_NAME = { K: "K", Q: "Q", A: "A", J: "鬼牌" };
  Room.modes.liarbar = {
    name: "騙子酒吧", minPlayers: 2, needsSongs: false,
    start: function (room) {
      var ms = room.ms;
      ms.order = shuffle(room.players.map(function (p) { return p.id; }));
      ms.alive = ms.order.slice();
      ms.gun = {};
      ms.order.forEach(function (id) { ms.gun[id] = { bullet: Math.floor(Math.random() * 6), pulls: 0 }; room.scores[id] = 0; });
      ms.devilOn = room.settings.liarDevil === "on";
      ms.round = 0; ms.deaths = 0; ms.shotSeq = 0;
      room.addLog("騙子酒吧開始。每位玩家持有一把六發的槍，其中只有一發子彈" + (ms.devilOn ? "（有惡魔牌）" : ""));
      bannerOf(room, "騙子酒吧", "蓋牌宣稱或揭穿謊言；說謊被抓到或抓錯人的玩家須扣一次扳機。");
      this.newRound(room, ms.order[0]);
    },
    newRound: function (room, starter) {
      var ms = room.ms, n = ms.alive.length, deck = [], k = 0;
      var jokers = n <= 4 ? 2 : 3, per = Math.max(6, Math.ceil((LB.hand * n - jokers) / 3));
      ["K", "Q", "A"].forEach(function (t) { for (var i = 0; i < per; i++) deck.push({ id: "c" + (k++), t: t, devil: i === 0 }); });
      for (var j = 0; j < jokers; j++) deck.push({ id: "c" + (k++), t: "J", devil: false });
      deck = shuffle(deck);
      ms.round++;
      room.qIdx = ms.round;
      ms.table = pick(["K", "Q", "A"]);
      ms.devilLive = ms.devilOn && n >= 3;
      ms.hands = {};
      ms.alive.forEach(function (id) { ms.hands[id] = deck.splice(0, LB.hand); });
      ms.pileCount = 0; ms.last = null; ms.rev = null; ms.shots = null; ms.first = true;
      ms.turn = ms.alive.indexOf(starter) >= 0 ? starter : ms.alive[0];
      ms.mustCall = false;
      ms.step = "play";
      room.addLog("第 " + ms.round + " 輪：" + LB_NAME[ms.table] + " 桌");
      room.setTimer(LB.turn * 1000, "p_turn");
    },
    isDevil: function (ms, c) { return ms.devilLive && c.devil && c.t === ms.table; },
    truth: function (ms, c) { return !this.isDevil(ms, c) && (c.t === ms.table || c.t === "J"); },
    after: function (ms, from, needCards) {
      var a = ms.alive, i = a.indexOf(from);
      for (var k = 1; k < a.length; k++) { var id = a[(i + k) % a.length]; if (!needCards || ms.hands[id].length) return id; }
      return null;
    },
    act: function (room, pid, a, d) {
      var ms = room.ms;
      if (ms.step !== "play") fail("請稍候");
      if (pid !== ms.turn) fail("尚未輪到你");
      if (a === "play") {
        if (ms.mustCall) fail("其他玩家都已沒有手牌，你只能喊騙子");
        var ids = String(d.cards || "").split(",").filter(Boolean), hand = ms.hands[pid], self = this;
        if (ids.length < 1 || ids.length > 3) fail("每次打出 1～3 張");
        var cards = ids.map(function (id) { var c = hand.filter(function (x) { return x.id === id; })[0]; if (!c) fail("你沒有這張牌"); return c; });
        if (cards.length > 1 && cards.some(function (c) { return self.isDevil(ms, c); })) fail("惡魔牌只能單獨打出");
        ms.hands[pid] = hand.filter(function (x) { return ids.indexOf(x.id) < 0; });
        ms.last = { by: pid, cards: cards };
        ms.pileCount += cards.length;
        ms.first = false;
        room.addLog(name(room, pid) + " 蓋上 " + cards.length + " 張，宣稱都是 " + LB_NAME[ms.table]);
        // 下一位：還有牌的人；如果只剩一個人有牌（或大家都沒牌了），輪到的人一定要喊騙子
        var holders = ms.alive.filter(function (id) { return ms.hands[id].length; });
        var nx = this.after(ms, pid, true);
        if (!nx) { nx = this.after(ms, pid, false); ms.mustCall = true; }
        else ms.mustCall = holders.length === 1 && holders[0] === nx;
        ms.turn = nx;
        return room.setTimer(LB.turn * 1000, "p_turn");
      }
      if (a === "call") {
        if (ms.first || !ms.last) fail("本輪尚無玩家出牌");
        return this.call(room, pid);
      }
      fail("無效的操作");
    },
    call: function (room, pid) {
      var ms = room.ms, acc = ms.last.by, self = this;
      var devil = ms.last.cards.some(function (c) { return self.isDevil(ms, c); });
      var lie = !devil && ms.last.cards.some(function (c) { return !self.truth(ms, c); });
      var shooters;
      if (devil) shooters = [pid].concat(ms.alive.filter(function (id) { return id !== pid && id !== acc && ms.hands[id].length; }));
      else shooters = [lie ? acc : pid];
      ms.rev = { by: pid, acc: acc, cards: ms.last.cards, lie: lie, devil: devil, shooters: shooters };
      ms.step = "reveal";
      room.addLog(name(room, pid) + " 對 " + name(room, acc) + " 喊：「騙子！」");
      ms.logs = [name(room, acc) + " 的牌是 " + ms.last.cards.map(function (c) { return self.isDevil(ms, c) ? "惡魔牌" : LB_NAME[c.t]; }).join("、") + "，" + (devil ? "是惡魔牌！" : lie ? name(room, acc) + " 說謊" : name(room, acc) + " 說的是真話")];
      room.setTimer(LB.reveal * 1000, "p_shoot");
    },
    shoot: function (room) {
      var ms = room.ms;
      (ms.logs || []).forEach(function (t) { room.addLog(t); });
      ms.logs = [];
      ms.shotSeq++;
      ms.shots = ms.rev.shooters.map(function (id) {
        var g = ms.gun[id], dead = g.pulls === g.bullet;
        g.pulls++;
        if (dead) {
          ms.alive = ms.alive.filter(function (x) { return x !== id; });
          ms.deaths++;
          room.scores[id] = ms.deaths;
        }
        ms.logs.push("🔫 " + name(room, id) + " 扣下扳機（第 " + g.pulls + " 發）…" + (dead ? "砰！出局" : "喀，空包彈"));
        return { pid: id, n: g.pulls, dead: dead };
      });
      ms.step = "shot";
      if (ms.alive.length === 1) room.scores[ms.alive[0]] = ms.order.length;
      room.setTimer(LB.shot(ms.shots.length) * 1000, "p_next");
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_turn" && ms.step === "play") {
        var p = ms.turn;
        if (ms.mustCall || (!ms.first && !ms.hands[p].length)) { room.addLog(name(room, p) + " 時間到，自動喊騙子"); return this.call(room, p); }
        var c = ms.hands[p][0];
        room.addLog(name(room, p) + " 時間到，自動蓋上 1 張");
        return this.act(room, p, "play", { cards: c.id });
      }
      if (kind === "p_shoot" && ms.step === "reveal") return this.shoot(room);
      if (kind === "p_next" && ms.step === "shot") {
        (ms.logs || []).forEach(function (t) { room.addLog(t); });
        ms.logs = [];
        if (ms.alive.length <= 1) return finish(room, ms.alive.length ? name(room, ms.alive[0]) + " 是最後存活的玩家，獲勝" : "所有玩家皆已倒下，無人獲勝");
        // 下一輪從被抓到說謊的人開始；不然就從他的下一位（還活著的）開始
        var rv = ms.rev, start = rv.acc;
        if (!(rv.lie && ms.alive.indexOf(start) >= 0)) {
          var i = ms.order.indexOf(rv.acc);
          for (var k = 1; k <= ms.order.length; k++) { var id = ms.order[(i + k) % ms.order.length]; if (ms.alive.indexOf(id) >= 0) { start = id; break; } }
        }
        return this.newRound(room, start);
      }
    },
    view: function (room, pid) {
      var ms = room.ms, self = this, counts = {}, pulls = {};
      ms.order.forEach(function (id) { counts[id] = ms.hands[id] ? ms.hands[id].length : 0; pulls[id] = ms.gun[id].pulls; });
      var mine = (ms.hands[pid] || []).map(function (c) { return { id: c.id, t: c.t, devil: self.isDevil(ms, c) }; });
      var showRev = (ms.step === "reveal" || ms.step === "shot" || room.status === "ended") && ms.rev;
      return {
        kind: "liarbar", step: ms.step, round: ms.round, table: ms.table, order: ms.order, alive: ms.alive, turn: ms.turn,
        hand: mine, counts: counts, pulls: pulls, mustCall: pid === ms.turn && ms.mustCall,
        canCall: pid === ms.turn && ms.step === "play" && !ms.first && !!ms.last, devilLive: ms.devilLive,
        last: ms.last ? { by: ms.last.by, n: ms.last.cards.length } : null, pileCount: ms.pileCount,
        rev: showRev ? { by: ms.rev.by, acc: ms.rev.acc, lie: ms.rev.lie, devil: ms.rev.devil, shooters: ms.rev.shooters, cards: ms.rev.cards.map(function (c) { return { t: c.t, devil: self.isDevil(ms, c), truth: self.truth(ms, c) }; }) } : null,
        shots: ms.step === "shot" || room.status === "ended" ? ms.shots : null, shotSeq: ms.shotSeq,
        progress: "第 " + ms.round + " 輪・" + LB_NAME[ms.table] + " 桌",
      };
    },
  };

  // ═════════ 誰是牛頭王（6 nimmt!）═════════
  // 1～104 號牌，每張有 1～7 個牛頭。每人 10 張，桌上 4 列。大家同時選一張，翻開後由小到大放：
  // 放到「最後一張比它小、而且最接近」的那一列；那列已經有 5 張就把 5 張收走（算牛頭），自己的牌變成新的開頭。
  // 比每一列都小的牌，要自己挑一列收走。一局 10 手，牛頭最少的人贏。
  var NM = { pick: 30, choose: 15, show: 1.2, after: 2.5 };
  function bulls(n) { return n === 55 ? 7 : n % 11 === 0 ? 5 : n % 10 === 0 ? 3 : n % 5 === 0 ? 2 : 1; }
  Room.modes.nimmt = {
    name: "誰是牛頭王", minPlayers: 2, needsSongs: false,
    start: function (room) {
      var ms = room.ms;
      if (room.players.length > 10) fail("最多 10 位玩家");
      var q = Number(room.settings.questions) || 1;
      ms.goal = q === 66 ? 66 : 0;
      ms.rounds = q === 66 ? 99 : Math.max(1, Math.min(5, q));
      ms.round = 0;
      ms.heads = {};
      room.players.forEach(function (p) { ms.heads[p.id] = 0; room.scores[p.id] = 0; });
      room.addLog("誰是牛頭王開始。" + (ms.goal ? "有玩家收取 66 頭牛即結束" : "共 " + ms.rounds + " 局") + "，牛頭最少的玩家獲勝");
      bannerOf(room, "誰是牛頭王", "所有玩家同時打出 1 張牌，放到第六張的玩家須收取整列牛頭。");
      this.newRound(room);
    },
    newRound: function (room) {
      var ms = room.ms, deck = [];
      for (var i = 1; i <= 104; i++) deck.push(i);
      deck = shuffle(deck);
      ms.round++;
      ms.hands = {};
      room.players.forEach(function (p) { ms.hands[p.id] = deck.splice(0, 10).sort(function (a, b) { return a - b; }); });
      ms.rows = [0, 1, 2, 3].map(function () { return [deck.shift()]; });
      ms.turnNo = 0;
      if (ms.round > 1) room.addLog("第 " + ms.round + " 局開始");
      this.nextTurn(room);
    },
    nextTurn: function (room) {
      var ms = room.ms;
      ms.turnNo++;
      room.qIdx = (ms.round - 1) * 10 + ms.turnNo;
      ms.picks = {}; ms.queue = null; ms.chooser = null; ms.took = []; ms.placing = null;
      ms.step = "pick";
      room.setTimer(NM.pick * 1000, "p_pick");
    },
    act: function (room, pid, a, d) {
      var ms = room.ms;
      if (a === "pick") {
        if (ms.step !== "pick") fail("目前無法出牌");
        if (!ms.hands[pid]) fail("你不在本局中");
        var c = Math.floor(Number(d.card));
        if (ms.hands[pid].indexOf(c) < 0) fail("你沒有這張牌");
        ms.picks[pid] = c;
        var waiting = room.players.filter(function (p) { return p.connected !== false && ms.picks[p.id] == null; });
        if (!waiting.length) this.reveal(room);
        return;
      }
      if (a === "row") {
        if (ms.step !== "choose" || pid !== ms.chooser) fail("目前不是你選擇列");
        var r = Math.floor(Number(d.row));
        if (!(r >= 0 && r < 4)) fail("沒有這一列");
        return this.takeRow(room, pid, r);
      }
      fail("無效的操作");
    },
    reveal: function (room) {
      var ms = room.ms;
      room.players.forEach(function (p) {
        if (ms.picks[p.id] == null) { var h = ms.hands[p.id]; ms.picks[p.id] = h[Math.floor(Math.random() * h.length)]; }
      });
      ms.queue = room.players.map(function (p) { return { pid: p.id, card: ms.picks[p.id] }; }).sort(function (x, y) { return x.card - y.card; });
      ms.shown = ms.queue.map(function (x) { return { pid: x.pid, card: x.card }; });
      ms.queue.forEach(function (x) { ms.hands[x.pid] = ms.hands[x.pid].filter(function (c) { return c !== x.card; }); });
      ms.step = "place";
      this.placeNext(room);
    },
    rowHeads: function (row) { return row.reduce(function (t, c) { return t + bulls(c); }, 0); },
    addHeads: function (room, pid, cards) {
      var ms = room.ms, n = this.rowHeads(cards);
      ms.heads[pid] += n;
      room.scores[pid] = -ms.heads[pid];
      ms.took.push({ pid: pid, n: n, cards: cards.slice() });
      return n;
    },
    placeNext: function (room) {
      var ms = room.ms;
      while (ms.queue.length) {
        var x = ms.queue[0], best = -1;
        ms.rows.forEach(function (row, i) { var last = row[row.length - 1]; if (last < x.card && (best < 0 || last > ms.rows[best][ms.rows[best].length - 1])) best = i; });
        if (best < 0) {
          ms.step = "choose";
          ms.chooser = x.pid;
          room.addLog(name(room, x.pid) + " 的 " + x.card + " 比每一列都小，須選擇一列收取");
          return room.setTimer(NM.choose * 1000, "p_choose");
        }
        ms.queue.shift();
        var row = ms.rows[best];
        if (row.length >= 5) {
          var n = this.addHeads(room, x.pid, row);
          room.addLog(name(room, x.pid) + " 放了 " + x.card + "，為第六張，收取 " + n + " 個牛頭");
          ms.rows[best] = [x.card];
        } else row.push(x.card);
      }
      ms.step = "result";
      room.setTimer(NM.after * 1000, "p_next");
    },
    takeRow: function (room, pid, r) {
      var ms = room.ms, x = ms.queue.shift();
      var n = this.addHeads(room, pid, ms.rows[r]);
      room.addLog(name(room, pid) + " 收取第 " + (r + 1) + " 列，" + n + " 個牛頭");
      ms.rows[r] = [x.card];
      ms.chooser = null;
      ms.step = "place";
      this.placeNext(room);
    },
    timer: function (room, kind) {
      var ms = room.ms, self = this;
      if (kind === "p_pick" && ms.step === "pick") return this.reveal(room);
      if (kind === "p_choose" && ms.step === "choose") {
        var best = 0;
        ms.rows.forEach(function (row, i) { if (self.rowHeads(row) < self.rowHeads(ms.rows[best])) best = i; });
        return this.takeRow(room, ms.chooser, best);
      }
      if (kind === "p_next" && ms.step === "result") {
        if (ms.turnNo < 10) return this.nextTurn(room);
        var max = Math.max.apply(null, room.players.map(function (p) { return ms.heads[p.id]; }));
        if ((ms.goal && max >= ms.goal) || (!ms.goal && ms.round >= ms.rounds)) {
          var best2 = room.players.slice().sort(function (a, b) { return ms.heads[a.id] - ms.heads[b.id]; })[0];
          return finish(room, "結束。" + name(room, best2.id) + " 只有 " + ms.heads[best2.id] + " 個牛頭，獲勝");
        }
        return this.newRound(room);
      }
    },
    view: function (room, pid) {
      var ms = room.ms, show = ms.step !== "pick";
      return {
        kind: "nimmt", step: ms.step, round: ms.round, rounds: ms.rounds, goal: ms.goal, turnNo: ms.turnNo,
        rows: ms.rows.map(function (row) { return row.map(function (c) { return { n: c, b: bulls(c) }; }); }),
        hand: (ms.hands[pid] || []).map(function (c) { return { n: c, b: bulls(c) }; }),
        myPick: ms.picks && ms.picks[pid] != null ? ms.picks[pid] : null, picked: Object.keys(ms.picks || {}),
        shown: show ? (ms.shown || []).map(function (x) { return { pid: x.pid, n: x.card, b: bulls(x.card) }; }) : null,
        chooser: ms.chooser, took: ms.took, heads: ms.heads,
        progress: "第 " + ms.round + " 局・第 " + ms.turnNo + " / 10 手",
      };
    },
  };

  // ═════════ 蟑螂撲克 ═════════
  // 8 種動物各 8 張，全部發完。輪到的人把一張牌蓋著交給別人，並說「這是 X」。
  // 收到的人可以：猜「是」或「不是」→ 翻開，猜對就由交牌的人收下，猜錯就自己收下；
  // 或偷看後再蓋著傳給還沒看過的人（可以換說法）。面前同一種動物收到 4 張的人輸；輪到你交牌卻沒牌了也輸。
  var CK = { act: 40, reveal: 4 };
  var CK_ANIMALS = [{ e: "🪳", n: "蟑螂" }, { e: "🐌", n: "蝸牛" }, { e: "🪰", n: "蒼蠅" }, { e: "🐸", n: "蟾蜍" }, { e: "🦂", n: "蠍子" }, { e: "🐞", n: "臭蟲" }, { e: "🦇", n: "蝙蝠" }, { e: "🕷️", n: "蜘蛛" }];
  Room.modes.roach = {
    name: "蟑螂撲克", minPlayers: 2, needsSongs: false,
    start: function (room) {
      var ms = room.ms, deck = [];
      for (var a = 0; a < 8; a++) for (var i = 0; i < 8; i++) deck.push(a);
      deck = shuffle(deck);
      ms.order = shuffle(room.players.map(function (p) { return p.id; }));
      ms.hands = {}; ms.front = {};
      ms.order.forEach(function (id) { ms.hands[id] = []; ms.front[id] = [0, 0, 0, 0, 0, 0, 0, 0]; room.scores[id] = 0; });
      deck.forEach(function (c, i) { ms.hands[ms.order[i % ms.order.length]].push(c); });
      ms.order.forEach(function (id) { ms.hands[id].sort(function (x, y) { return x - y; }); });
      ms.active = ms.order[0];
      ms.chain = null; ms.last = null; ms.no = 0;
      ms.step = "give";
      room.addLog("蟑螂撲克開始。面前同一種動物收取 4 張的玩家落敗");
      bannerOf(room, "蟑螂撲克", "將牌蓋著交給其他玩家並宣稱是某種動物，由對方猜測真假。");
      room.setTimer(CK.act * 1000, "p_act");
    },
    act: function (room, pid, a, d) {
      var ms = room.ms;
      var claim = Math.floor(Number(d.claim)), to = d.to;
      if (a === "give") {
        if (ms.step !== "give" || pid !== ms.active) fail("尚未輪到你交牌");
        var card = Math.floor(Number(d.card));
        if (ms.hands[pid].indexOf(card) < 0) fail("你沒有這張牌");
        if (!(claim >= 0 && claim < 8)) fail("請選擇你要宣稱的動物");
        if (to === pid || ms.order.indexOf(to) < 0) fail("請選擇一位玩家");
        ms.hands[pid].splice(ms.hands[pid].indexOf(card), 1);
        ms.no++;
        ms.chain = { card: card, from: pid, to: to, claim: claim, seen: [pid], passes: 0 };
        ms.step = "decide";
        room.addLog(name(room, pid) + " 將 1 張牌交給 " + name(room, to) + "：「這是" + CK_ANIMALS[claim].n + "」");
        return room.setTimer(CK.act * 1000, "p_act");
      }
      if (ms.step !== "decide" || pid !== ms.chain.to) fail("目前不是你決定");
      var ch = ms.chain;
      if (a === "peek") {
        if (!ms.order.some(function (id) { return ch.seen.indexOf(id) < 0 && id !== pid; })) fail("所有玩家都已查看過這張牌，只能猜測");
        ch.peeked = true;
        if (ch.seen.indexOf(pid) < 0) ch.seen.push(pid);
        return;
      }
      if (a === "guess") {
        if (ch.peeked) fail("查看後須傳給其他玩家");
        var sayTrue = d.yes === true || d.yes === "1" || d.yes === 1, isTrue = ch.card === ch.claim;
        var right = sayTrue === isTrue, loser = right ? ch.from : pid;
        return this.settle(room, loser, sayTrue, right);
      }
      if (a === "pass") {
        if (ch.seen.indexOf(pid) < 0) ch.seen.push(pid);
        var left = ms.order.filter(function (id) { return ch.seen.indexOf(id) < 0; });
        if (!left.length) fail("所有玩家都已查看過這張牌，只能猜測");
        if (left.indexOf(to) < 0) fail("只能傳給尚未查看過這張牌的玩家");
        if (!(claim >= 0 && claim < 8)) fail("請選擇你要宣稱的動物");
        ch.from = pid; ch.to = to; ch.claim = claim; ch.passes++; ch.peeked = false;
        room.addLog(name(room, pid) + " 查看後傳給 " + name(room, to) + "：「這是" + CK_ANIMALS[claim].n + "」");
        return room.setTimer(CK.act * 1000, "p_act");
      }
      fail("無效的操作");
    },
    settle: function (room, loser, sayTrue, right) {
      var ms = room.ms, ch = ms.chain;
      ms.front[loser][ch.card]++;
      room.scores[loser] = -Math.max.apply(null, ms.front[loser]);
      ms.last = { card: ch.card, claim: ch.claim, by: ch.to, from: ch.from, sayTrue: sayTrue, right: right, loser: loser };
      room.addLog(name(room, ch.to) + " 猜「" + (sayTrue ? "是" : "不是") + "」，翻開是" + CK_ANIMALS[ch.card].n + "，" + (right ? "猜對，" : "猜錯，") + name(room, loser) + " 收取");
      ms.step = "reveal";
      ms.active = loser;
      if (ms.front[loser][ch.card] >= 4) return finish(room, name(room, loser) + " 收取 4 張" + CK_ANIMALS[ch.card].n + "，落敗");
      room.setTimer(CK.reveal * 1000, "p_next");
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_act") {
        if (ms.step === "give") {
          var h = ms.hands[ms.active];
          var others = ms.order.filter(function (id) { return id !== ms.active; });
          room.addLog(name(room, ms.active) + " 時間到，隨機交出 1 張");
          return this.act(room, ms.active, "give", { card: h[0], claim: h[0], to: others[Math.floor(Math.random() * others.length)] });
        }
        if (ms.step === "decide" && ms.chain.peeked) {
          var left = ms.order.filter(function (id) { return ms.chain.seen.indexOf(id) < 0; });
          room.addLog(name(room, ms.chain.to) + " 時間到，依原本的說法傳出");
          return this.act(room, ms.chain.to, "pass", { claim: ms.chain.claim, to: left[Math.floor(Math.random() * left.length)] });
        }
        if (ms.step === "decide") { room.addLog(name(room, ms.chain.to) + " 時間到，自動猜「是」"); return this.act(room, ms.chain.to, "guess", { yes: 1 }); }
      }
      if (kind === "p_next" && ms.step === "reveal") {
        ms.chain = null;
        if (!ms.hands[ms.active].length) return finish(room, name(room, ms.active) + " 輪到交牌時已沒有手牌，落敗");
        ms.step = "give";
        return room.setTimer(CK.act * 1000, "p_act");
      }
    },
    view: function (room, pid) {
      var ms = room.ms, ch = ms.chain, counts = {};
      ms.order.forEach(function (id) { counts[id] = ms.hands[id].length; });
      var iSaw = ch && ch.seen.indexOf(pid) >= 0 && (pid !== ch.to || ch.peeked);
      return {
        kind: "roach", step: ms.step, order: ms.order, active: ms.active, animals: CK_ANIMALS,
        hand: ms.hands[pid] || [], counts: counts, front: ms.front,
        chain: ch ? { from: ch.from, to: ch.to, claim: ch.claim, seen: ch.seen, passes: ch.passes, card: iSaw ? ch.card : null, peeked: !!ch.peeked } : null,
        canPass: !!(ch && ch.to === pid && ms.order.some(function (id) { return ch.seen.indexOf(id) < 0 && id !== pid; })),
        passTo: ch && ch.to === pid ? ms.order.filter(function (id) { return ch.seen.indexOf(id) < 0 && id !== pid; }) : [],
        last: ms.step === "reveal" || room.status === "ended" ? ms.last : null,
        progress: "第 " + ms.no + " 手",
      };
    },
  };

  // ═════════ 情書（Love Letter）═════════
  // 普通版 16 張，2～4 人：衛兵×5、神父×2、男爵×2、侍女×2、王子×2、國王、伯爵夫人、公主。
  // 豪華版 32 張，2～8 人（Love Letter Premium）：再加女衛兵×3、樞機主教×2、男爵夫人×2、追隨者×2、伯爵×2、警官、太后、主教、小丑、刺客。
  // 每人手上 1 張，輪到時抽 1 張再出 1 張。牌堆抽完時手牌最大的人、或最後剩下的人贏得這輪的信物。先拿到指定數量信物的人獲勝。
  // 牌的代號：1～8 是普通版的牌；豪華版新增的牌是 10～20，牌上的數字一律是「代號 % 10」（小丑 10 和刺客 20 是 0，女衛兵 11 是 1，主教 19 是 9）
  var LL = { turn: 40, roundEnd: 7, redraw: 20 };
  var LL_CARDS = {
    1: { n: "衛兵", d: "猜測一位玩家的手牌（不能猜衛兵），猜中時該玩家出局" },
    2: { n: "神父", d: "查看一位玩家的手牌" },
    3: { n: "男爵", d: "與一位玩家比較手牌，數字較小的玩家出局" },
    4: { n: "侍女", d: "直到你的下一回合，其他玩家不能指定你" },
    5: { n: "王子", d: "指定一位玩家（可以是自己）棄置手牌並重新抽取" },
    6: { n: "國王", d: "與一位玩家交換手牌" },
    7: { n: "伯爵夫人", d: "手上有國王或王子時，必須打出伯爵夫人" },
    8: { n: "公主", d: "打出或被棄置時出局" },
    10: { n: "小丑", d: "指定另一位玩家；該玩家贏得本輪時，你也取得 1 枚信物（即使你已出局）" },
    11: { n: "衛兵", d: "猜測一位玩家的手牌數字（不能猜 1），猜中時該玩家出局" },
    12: { n: "樞機主教", d: "指定兩位玩家（可以包括自己）交換手牌，再查看其中一位的手牌" },
    13: { n: "男爵夫人", d: "查看一到兩位玩家的手牌" },
    14: { n: "追隨者", d: "指定一位玩家（可以是自己）；之後第一張需要選擇對象的牌，必須選擇該玩家" },
    15: { n: "伯爵", d: "打出時沒有效果；牌堆抽完比較手牌時，棄牌區每有 1 張伯爵，手牌數字加 1" },
    16: { n: "警官", d: "打出時沒有效果；之後你出局時，若警官在你的棄牌區，你取得 1 枚信物" },
    17: { n: "太后", d: "與一位玩家秘密比較手牌，數字較大的玩家出局" },
    19: { n: "主教", d: "猜測一位玩家的手牌數字（不能猜 1），猜中時你取得 1 枚信物，該玩家可以選擇棄牌重抽；比較手牌時輸給公主" },
    20: { n: "刺客", d: "打出時沒有效果；持有時若被衛兵指定，打出衛兵的玩家出局，你棄置刺客並重新抽取" },
  };
  var LL_PREMIUM_D = { 1: "猜測一位玩家的手牌數字（不能猜 1），猜中時該玩家出局", 8: "打出或被棄置時出局；比較手牌時贏過主教" }; // 豪華版改寫的說明
  var LL_DECK = {
    classic: [[1, 5], [2, 2], [3, 2], [4, 2], [5, 2], [6, 1], [7, 1], [8, 1]],
    premium: [[1, 5], [11, 3], [2, 2], [12, 2], [3, 2], [13, 2], [4, 2], [14, 2], [5, 2], [15, 2], [6, 1], [16, 1], [7, 1], [17, 1], [8, 1], [19, 1], [10, 1], [20, 1]],
  };
  // 要選人的牌：o 選另一個人；s 選一個人（可以選自己）；o2 選一到兩個別人；s2 選剛好兩個人（可以包括自己）
  var LL_PICK = { 1: "o", 11: "o", 2: "o", 3: "o", 6: "o", 17: "o", 19: "o", 10: "o", 13: "o2", 5: "s", 14: "s", 12: "s2" };
  function llv(c) { return c % 10; }
  function llCard(c) { return LL_CARDS[c].n + "（" + llv(c) + "）"; }
  Room.modes.letter = {
    name: "情書", minPlayers: 2, needsSongs: false,
    start: function (room) {
      var ms = room.ms, pre = room.settings.llSet === "premium";
      if (!pre && room.players.length > 4) fail("情書普通版最多 4 位玩家，5～8 人請選擇豪華版");
      if (room.players.length > 8) fail("情書最多 8 位玩家");
      ms.set = pre ? "premium" : "classic";
      ms.order = shuffle(room.players.map(function (p) { return p.id; }));
      ms.goal = Math.max(1, Math.min(7, Number(room.settings.questions) || 3));
      ms.tokens = {};
      ms.order.forEach(function (id) { ms.tokens[id] = 0; room.scores[id] = 0; });
      ms.round = 0; ms.only = null;
      room.addLog("情書" + (pre ? "豪華版" : "") + "開始，最先取得 " + ms.goal + " 枚信物的玩家獲勝");
      bannerOf(room, pre ? "情書・豪華版" : "情書", pre ? "豪華版共 32 張牌、新增十種角色；輪到你時抽取 1 張、打出 1 張" : "把情書送到公主手上！輪到你時抽取 1 張、打出 1 張");
      this.newRound(room, ms.order[0]);
    },
    newRound: function (room, starter) {
      var ms = room.ms, deck = [];
      LL_DECK[ms.set].forEach(function (x) { for (var i = 0; i < x[1]; i++) deck.push(x[0]); });
      deck = shuffle(deck);
      ms.round++;
      room.qIdx = ms.round;
      ms.burn = deck.shift();
      ms.faceUp = ms.order.length === 2 ? deck.splice(0, 3) : [];
      ms.hands = {}; ms.out = {}; ms.safe = {}; ms.played = {}; ms.bye = {};
      ms.order.forEach(function (id) {
        ms.played[id] = [];
        if (ms.only && ms.only.indexOf(id) < 0) { ms.hands[id] = []; ms.out[id] = true; ms.bye[id] = true; } // 加賽：信物並列的人才上場
        else ms.hands[id] = [deck.shift()];
      });
      ms.deck = deck;
      ms.turn = starter;
      ms.last = null; ms.secret = {}; ms.peek = {}; ms.roundWin = null;
      ms.syco = null; ms.jester = null; ms.redraw = null; ms.gains = []; ms.winNow = null;
      this.beginTurn(room);
    },
    alive: function (ms) { return ms.order.filter(function (id) { return !ms.out[id]; }); },
    beginTurn: function (room) {
      var ms = room.ms;
      delete ms.safe[ms.turn];
      ms.hands[ms.turn].push(ms.deck.shift());
      ms.step = "play";
      room.setTimer(LL.turn * 1000, "p_turn");
    },
    draw: function (ms) { // 牌堆空了就拿開局蓋掉的那張（只有一張）
      if (ms.deck.length) return ms.deck.shift();
      var b = ms.burn; ms.burn = null; return b;
    },
    eliminate: function (room, id, why) {
      var ms = room.ms, cop = ms.set === "premium" && ms.played[id].indexOf(16) >= 0; // 警官要在出局前就已經在棄牌區
      ms.out[id] = true;
      ms.hands[id].forEach(function (c) { ms.played[id].push(c); });
      ms.hands[id] = [];
      if (ms.syco === id) ms.syco = null;
      if (ms.outs) ms.outs.push(id);
      room.addLog(name(room, id) + " 出局（" + why + "）");
      if (cop) this.gain(room, id, "出局時警官在棄牌區");
    },
    leaders: function (ms) { // 已經有人達到目標時，信物最多的人；還沒有人達到時是 null
      var top = Math.max.apply(null, ms.order.map(function (id) { return ms.tokens[id]; }));
      return top >= ms.goal ? ms.order.filter(function (id) { return ms.tokens[id] === top; }) : null;
    },
    gain: function (room, id, why) { // 豪華版在一輪中間拿到信物（主教、警官）：達到目標就立刻獲勝
      var ms = room.ms;
      ms.tokens[id]++; room.scores[id] = ms.tokens[id];
      ms.gains.push({ id: id, why: why });
      room.addLog(name(room, id) + " 取得信物 💌（" + why + "）");
      var L = this.leaders(ms);
      if (!ms.winNow && L && L.length === 1) ms.winNow = { id: L[0], why: why };
    },
    // 這張牌可以選誰、選得到人嗎。F 是追隨者指定的人：要選人的牌一定要選到他，選不到就沒有效果
    choice: function (ms, pid, c) {
      var k = LL_PICK[c], others = this.alive(ms).filter(function (id) { return id !== pid && !ms.safe[id]; });
      if (!k) return { k: null, pool: [], can: true };
      var pool = k.charAt(0) === "s" ? others.concat([pid]) : others;
      var F = ms.set === "premium" && ms.syco && !ms.out[ms.syco] ? ms.syco : null;
      var enough = k === "s2" ? pool.length >= 2 : pool.length >= 1;
      return { k: k, pool: pool, F: F, can: enough && (!F || pool.indexOf(F) >= 0) };
    },
    act: function (room, pid, a, d) {
      var ms = room.ms, pre = ms.set === "premium";
      if (a === "redraw") return this.redrawAct(room, pid, d);
      if (a !== "play") fail("無效的操作");
      if (ms.step !== "play" || pid !== ms.turn) fail("尚未輪到你");
      var hand = ms.hands[pid], c = Math.floor(Number(d.card));
      var idx = hand.indexOf(c);
      if (idx < 0) fail("你沒有這張牌");
      if ((c === 5 || c === 6) && hand.indexOf(7) >= 0) fail("手上有伯爵夫人和" + LL_CARDS[c].n + "時，必須打出伯爵夫人");
      var ch = this.choice(ms, pid, c), k = ch.k, pool = ch.pool, F = ch.F;
      var t1 = d.target || null, t2 = d.target2 || null, g = Math.floor(Number(d.guess));
      if (k && ch.can) {
        if (pool.indexOf(t1) < 0) fail(k === "s" ? "請選擇一位玩家（也可以選擇自己）" : k === "s2" ? "請選擇兩位玩家（可以包括自己）" : "請選擇一位可以指定的玩家");
        if (k === "s2") { if (pool.indexOf(t2) < 0 || t2 === t1) fail("請選擇兩位玩家（可以包括自己）"); }
        else if (k === "o2") { if (t2 && (pool.indexOf(t2) < 0 || t2 === t1)) fail("請再選擇另一位可以指定的玩家"); }
        else t2 = null;
        if (F && t1 !== F && t2 !== F) fail(name(room, F) + " 被追隨者指定，這張牌必須選擇他");
        if (c === 1 || c === 11 || c === 19) { if (!(pre ? g >= 0 && g <= 9 && g !== 1 : g >= 2 && g <= 8)) fail(pre ? "請猜測一個數字（不能猜 1）" : "請猜測一張牌（不能猜衛兵）"); }
      }
      hand.splice(idx, 1);
      ms.played[pid].push(c);
      if (k) ms.syco = null; // 要選人的牌打出了，追隨者的指定就用掉
      ms.outs = []; ms.winNow = null;
      var text = name(room, pid) + " 打出" + LL_CARDS[c].n, peek = {}, last = { card: c, by: pid };
      var who = function (id) { return id === pid ? "自己" : name(room, id); };
      if (k && !ch.can) {
        if (F && pool.indexOf(F) < 0) text += F === pid ? "，但追隨者指定了自己，這張牌不能選擇自己，沒有效果" : "，但被追隨者指定的 " + name(room, F) + " 目前無法選擇，沒有效果";
        else text += c === 12 ? "，但可選擇的玩家不足兩位，沒有效果" : "，但其他玩家都受到保護，沒有效果";
      } else if (c === 1 || c === 11) {
        last.to = t1;
        text += pre ? "，猜 " + name(room, t1) + " 的手牌是 " + g : "，猜 " + name(room, t1) + " 是" + LL_CARDS[g].n;
        if (pre && ms.hands[t1][0] === 20) {
          text += "，" + name(room, t1) + " 亮出刺客，" + name(room, pid) + " 出局，" + name(room, t1) + " 棄置刺客並重新抽取";
          this.eliminate(room, pid, "衛兵指定到刺客");
          ms.played[t1].push(ms.hands[t1].shift());
          var na = this.draw(ms); if (na != null) ms.hands[t1].push(na);
        } else if (llv(ms.hands[t1][0]) === g) { text += "，猜中"; this.eliminate(room, t1, "被衛兵猜中"); }
        else text += "，沒猜中";
      } else if (c === 2) {
        last.to = t1;
        text += "，查看了 " + name(room, t1) + " 的手牌";
        peek[pid] = { k: "see", c: [[t1, ms.hands[t1][0]]] };
      } else if (c === 12) {
        last.to = t1; last.to2 = t2;
        var tmp2 = ms.hands[t1]; ms.hands[t1] = ms.hands[t2]; ms.hands[t2] = tmp2;
        var lk = t1 === pid ? t2 : t2 === pid ? t1 : d.look === t2 ? t2 : t1;
        text += "，讓 " + who(t1) + " 和 " + who(t2) + " 交換手牌，再查看了 " + name(room, lk) + " 的手牌";
        peek[pid] = { k: "see", c: [[lk, ms.hands[lk][0]]], sw: [t1, t2] };
      } else if (c === 3 || c === 17) {
        last.to = t1;
        var mv = hand[0], tv = ms.hands[t1][0], dow = c === 17;
        text += dow ? "，和 " + name(room, t1) + " 秘密比較手牌" : "，和 " + name(room, t1) + " 比較手牌";
        peek[pid] = { k: dow ? "dow" : "cmp", c: [[pid, mv], [t1, tv]] };
        peek[t1] = { k: dow ? "dow" : "cmp", c: [[t1, tv], [pid, mv]] };
        if (llv(mv) !== llv(tv)) {
          var lose = (llv(mv) < llv(tv)) !== dow ? pid : t1;
          text += "，" + name(room, lose) + (dow ? " 比較大" : " 比較小");
          this.eliminate(room, lose, dow ? "太后比輸" : "男爵比輸");
        } else text += "，平手";
      } else if (c === 13) {
        last.to = t1; if (t2) last.to2 = t2;
        text += "，查看了 " + name(room, t1) + (t2 ? " 和 " + name(room, t2) : "") + " 的手牌";
        peek[pid] = { k: "see", c: [[t1, ms.hands[t1][0]]].concat(t2 ? [[t2, ms.hands[t2][0]]] : []) };
      } else if (c === 4) { ms.safe[pid] = true; text += "，受到保護"; }
      else if (c === 14) {
        last.to = t1; ms.syco = t1;
        text += "，指定" + (t1 === pid ? "自己" : " " + name(room, t1) + " ") + "：下一張需要選擇對象的牌必須選擇" + (t1 === pid ? "自己" : "他");
      } else if (c === 5) {
        last.to = t1;
        var dc = ms.hands[t1].shift();
        ms.played[t1].push(dc);
        text += "，讓 " + who(t1) + " 棄置" + LL_CARDS[dc].n;
        if (dc === 8) this.eliminate(room, t1, "棄置了公主");
        else { var nd = this.draw(ms); if (nd != null) ms.hands[t1].push(nd); }
      } else if (c === 6) {
        last.to = t1;
        var tmp = ms.hands[t1]; ms.hands[t1] = ms.hands[pid]; ms.hands[pid] = tmp;
        text += "，和 " + name(room, t1) + " 交換手牌";
      } else if (c === 8) this.eliminate(room, pid, "打出公主");
      else if (c === 19) {
        last.to = t1;
        text += "，猜 " + name(room, t1) + " 的手牌是 " + g;
        if (llv(ms.hands[t1][0]) === g) {
          text += "，猜中，" + name(room, pid) + " 取得信物";
          this.gain(room, pid, "主教猜中");
          if (!ms.winNow && !ms.out[t1]) { ms.redraw = { to: t1, by: pid, guess: g }; ms.step = "redraw"; }
        } else text += "，沒猜中";
      } else if (c === 10) {
        last.to = t1; ms.jester = { by: pid, to: t1 };
        text += "，猜 " + name(room, t1) + " 會贏得這一輪";
      } else if (c === 15 || c === 16 || c === 20) text += "（沒有效果）";
      last.text = text; last.outs = ms.outs.slice();
      ms.last = last;
      ms.secret = {}; ms.peek = peek;
      Object.keys(peek).forEach(function (id) { ms.secret[id] = this.peekText(room, id, peek[id]); }, this);
      room.addLog(text);
      if (ms.winNow) return this.instant(room);
      if (ms.step === "redraw") return room.setTimer(LL.redraw * 1000, "p_redraw");
      return this.endTurn(room);
    },
    peekText: function (room, me, p) { // 只有自己看得到的那句話（男爵的句子和以前一樣）
      if (p.k === "see") return p.c.map(function (x) { return name(room, x[0]) + " 的手牌是「" + llCard(x[1]) + "」"; }).join("；");
      return (p.c[0][0] === me ? "你的「" + llCard(p.c[0][1]) + "」對上 " + name(room, p.c[1][0]) + " 的「" + llCard(p.c[1][1]) + "」" : "");
    },
    redrawAct: function (room, pid, d) { // 主教猜中後，被猜中的人決定要不要丟牌重抽
      var ms = room.ms, R = ms.redraw;
      if (ms.step !== "redraw" || !R || R.to !== pid) fail("目前無法重抽");
      ms.outs = []; ms.winNow = null;
      var text;
      if (d && d.yes) {
        var dc = ms.hands[pid].shift();
        ms.played[pid].push(dc);
        text = name(room, pid) + " 棄置" + LL_CARDS[dc].n + "並重新抽取";
        if (dc === 8) this.eliminate(room, pid, "棄置了公主");
        else { var nc = this.draw(ms); if (nc != null) ms.hands[pid].push(nc); }
      } else text = name(room, pid) + " 保留手牌，不重抽";
      ms.redraw = null; ms.step = "play";
      ms.last = { card: ms.last.card, by: ms.last.by, to: ms.last.to, text: ms.last.text + "；" + text, outs: (ms.last.outs || []).concat(ms.outs), rd: d && d.yes ? 1 : 2 };
      room.addLog(text);
      if (ms.winNow) return this.instant(room);
      return this.endTurn(room);
    },
    instant: function (room) { // 一輪中間有人拿到足夠的信物：馬上結束
      var ms = room.ms, W = ms.winNow;
      ms.redraw = null; ms.step = "roundEnd";
      ms.roundWin = { pids: [W.id], why: W.why, hands: {}, instant: 1, gains: ms.gains.slice() };
      this.alive(ms).forEach(function (id) { if (ms.hands[id].length) ms.roundWin.hands[id] = ms.hands[id][0]; });
      return finish(room, name(room, W.id) + " 收集到 " + ms.tokens[W.id] + " 枚信物，獲勝");
    },
    endTurn: function (room) {
      var ms = room.ms, alive = this.alive(ms), pre = ms.set === "premium";
      if (alive.length === 1) return this.roundOver(room, [alive[0]], "其他玩家皆已出局");
      if (!ms.deck.length) {
        // 比手牌：豪華版加上伯爵；公主一定贏過主教
        var sc = {}, bonus = {}, pb = false, pr = alive.filter(function (id) { return ms.hands[id][0] === 8; })[0];
        alive.forEach(function (id) { bonus[id] = pre ? ms.played[id].filter(function (x) { return x === 15; }).length : 0; sc[id] = llv(ms.hands[id][0]) + bonus[id]; });
        if (pre && pr) alive.forEach(function (id) { if (ms.hands[id][0] === 19 && sc[id] >= sc[pr]) { sc[id] = sc[pr] - 0.5; pb = true; } });
        var best = Math.max.apply(null, alive.map(function (id) { return sc[id]; }));
        var win = alive.filter(function (id) { return sc[id] === best; });
        if (win.length > 1) {
          var sum = function (id) { return ms.played[id].reduce(function (t, c) { return t + llv(c); }, 0); };
          var bs = Math.max.apply(null, win.map(sum));
          win = win.filter(function (id) { return sum(id) === bs; });
        }
        return this.roundOver(room, win, "牌堆已抽完，比較手牌大小", pre ? { bonus: bonus, pb: pb } : null);
      }
      var i = ms.order.indexOf(ms.turn);
      for (var k = 1; k <= ms.order.length; k++) { var id = ms.order[(i + k) % ms.order.length]; if (!ms.out[id]) { ms.turn = id; break; } }
      this.beginTurn(room);
    },
    roundOver: function (room, winners, why, o) {
      var ms = room.ms, pre = ms.set === "premium";
      winners.forEach(function (id) { ms.tokens[id]++; room.scores[id] = ms.tokens[id]; });
      ms.roundWin = { pids: winners, why: why, hands: {} };
      this.alive(ms).forEach(function (id) { ms.roundWin.hands[id] = ms.hands[id][0]; });
      ms.step = "roundEnd"; ms.redraw = null;
      room.addLog(why + "，" + winners.map(function (id) { return name(room, id); }).join("、") + " 取得信物 💌");
      if (!pre) {
        var champ = winners.filter(function (id) { return ms.tokens[id] >= ms.goal; })[0];
        if (champ) return finish(room, name(room, champ) + " 收集到 " + ms.goal + " 枚信物，獲勝");
        ms.next = winners[0];
        return room.setTimer(LL.roundEnd * 1000, "p_next");
      }
      // 豪華版：小丑猜中也拿信物；有人達到目標時，信物最多的人獲勝，並列就由並列的人加賽一輪
      var J = ms.jester;
      if (J && winners.indexOf(J.to) >= 0) {
        ms.tokens[J.by]++; room.scores[J.by] = ms.tokens[J.by];
        ms.gains.push({ id: J.by, why: "小丑猜中" });
        room.addLog(name(room, J.by) + " 的小丑猜中，也取得信物 💌");
      }
      ms.roundWin.jester = J ? { by: J.by, to: J.to, got: winners.indexOf(J.to) >= 0 } : null;
      ms.roundWin.gains = ms.gains.slice();
      if (o) { ms.roundWin.bonus = o.bonus; ms.roundWin.pb = o.pb; }
      if (ms.only) ms.roundWin.tb = 1;
      var L = this.leaders(ms);
      if (L && L.length === 1) return finish(room, name(room, L[0]) + " 收集到 " + ms.tokens[L[0]] + " 枚信物，獲勝");
      ms.only = L;
      if (L) { ms.roundWin.tie = L; room.addLog(L.map(function (id) { return name(room, id); }).join("、") + " 的信物數量相同，加賽一輪"); }
      ms.next = L ? (winners.filter(function (id) { return L.indexOf(id) >= 0; })[0] || L[0]) : winners[0];
      room.setTimer(LL.roundEnd * 1000, "p_next");
    },
    auto: function (ms, p, c) { // 時間到時自動出牌要選的人
      var ch = this.choice(ms, p, c), k = ch.k;
      var t1 = ch.F && ch.pool.indexOf(ch.F) >= 0 ? ch.F : k && k.charAt(0) === "s" ? p : ch.pool[0];
      var t2 = k === "s2" ? ch.pool.filter(function (id) { return id !== t1; })[0] : null;
      return { card: c, target: t1 || "", target2: t2 || "", guess: 2 };
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_turn" && ms.step === "play") {
        var p = ms.turn, hand = ms.hands[p];
        var c = hand.indexOf(7) >= 0 && (hand.indexOf(5) >= 0 || hand.indexOf(6) >= 0) ? 7 : hand.filter(function (x) { return x !== 8; }).sort(function (x, y) { return llv(x) - llv(y); })[0] || hand[0];
        room.addLog(name(room, p) + " 時間到，自動打出 1 張牌");
        var tries = [c].concat(hand.filter(function (x, i) { return i !== hand.indexOf(c); }));
        for (var i = 0; i < tries.length; i++) { try { return this.act(room, p, "play", this.auto(ms, p, tries[i])); } catch (e) { if (i === tries.length - 1) throw e; } }
      }
      if (kind === "p_redraw" && ms.step === "redraw") { room.addLog(name(room, ms.redraw.to) + " 時間到，保留手牌"); return this.redrawAct(room, ms.redraw.to, { yes: 0 }); }
      if (kind === "p_next" && ms.step === "roundEnd") return this.newRound(room, ms.next);
    },
    cardsOf: function (ms) {
      if (ms.set !== "premium") return LL_CARDS;
      var o = {};
      Object.keys(LL_CARDS).forEach(function (k) { o[k] = { n: LL_CARDS[k].n, d: LL_PREMIUM_D[k] || LL_CARDS[k].d }; });
      return o;
    },
    view: function (room, pid) {
      var ms = room.ms;
      var mine = ms.step === "play" && pid === ms.turn;
      return {
        kind: "letter", set: ms.set || "classic", step: ms.step, order: ms.order, turn: ms.turn, round: ms.round, goal: ms.goal, tokens: ms.tokens,
        hand: ms.hands[pid] || [], cards: this.cardsOf(ms), out: ms.out, safe: ms.safe, played: ms.played, faceUp: ms.faceUp,
        deckCount: ms.deck.length, last: ms.last, secret: ms.secret[pid] || null, peek: ms.peek ? ms.peek[pid] || null : null,
        targets: mine ? this.alive(ms).filter(function (id) { return id !== pid && !ms.safe[id]; }) : [],
        syco: ms.syco || null, jester: ms.jester || null, bye: ms.bye || {}, only: ms.only || null,
        redraw: ms.redraw ? { to: ms.redraw.to, by: ms.redraw.by, guess: ms.redraw.guess } : null,
        roundWin: ms.step === "roundEnd" || room.status === "ended" ? ms.roundWin : null,
        progress: "第 " + ms.round + " 輪" + (ms.only ? "（加賽）" : "") + "・牌堆剩 " + ms.deck.length + " 張",
      };
    },
  };

  // ═════════ 吸爆鬆餅（Muffin Time 網路版，卡片是自己設計的）═════════
  // 每人 3 張。輪到你：可以先蓋一張陷阱（面前最多 3 張），再「抽 1 張」或「出 1 張行動牌」。
  // 行動牌或陷阱觸發時，大家有幾秒可以出反制牌擋下（反制也能被反制）。
  // 手上剛好 10 張時系統自動宣布「鬆餅時間！」；輪到你時還是剛好 10 張就贏。
  var MF = { turn: 30, window: 3.5, mini: 10, start: 3 };
  var MF_CARDS = {
    steal1: { type: "action", n: "順手牽羊", d: "從一位玩家的手牌中隨機搶奪 1 張", c: 5, tgt: true },
    draw2: { type: "action", n: "大豐收", d: "抽取 2 張", c: 5 },
    give2: { type: "action", n: "送你禮物", d: "隨機將你的 2 張手牌交給一位玩家", c: 4, tgt: true },
    swap: { type: "action", n: "交換人生", d: "與一位玩家交換全部手牌", c: 2, tgt: true },
    passall: { type: "action", n: "大風吹", d: "所有玩家將手牌傳給下一位", c: 2 },
    halve: { type: "action", n: "減肥日", d: "手牌最多的玩家（並列皆適用）棄置一半", c: 2 },
    discard2: { type: "action", n: "掃把星", d: "讓一位玩家隨機棄置 2 張", c: 4, tgt: true },
    reset: { type: "action", n: "重新開始", d: "讓一位玩家棄置全部手牌，再抽取 3 張", c: 2, tgt: true },
    reverse: { type: "action", n: "回頭是岸", d: "改變方向，你再抽取 1 張", c: 2 },
    rps: { type: "action", n: "猜拳對決", d: "與一位玩家猜拳，勝方隨機搶奪對方 2 張", c: 3, tgt: true },
    peek: { type: "action", n: "偷看口袋", d: "查看一位玩家的手牌，並搶奪其中 1 張", c: 3, tgt: true },
    robin: { type: "action", n: "劫富濟貧", d: "手牌最少的玩家從手牌最多的玩家處隨機取得 2 張", c: 2 },
    skip: { type: "action", n: "先睡一下", d: "下一位玩家跳過一回合，你抽取 1 張", c: 2 },
    alldraw: { type: "action", n: "見者有份", d: "所有玩家各抽取 1 張", c: 2 },
    revenge: { type: "trap", n: "以牙還牙", d: "陷阱：有玩家搶奪你的牌時，你從該玩家處隨機搶奪 2 張", c: 3 },
    mirror: { type: "trap", n: "照妖鏡", d: "陷阱：有玩家對你打出行動牌時，效果改為作用在該玩家身上", c: 3 },
    thief: { type: "trap", n: "鬆餅小偷", d: "陷阱：有玩家宣告鬆餅時間時，你從該玩家處隨機搶奪 1 張", c: 3 },
    copycat: { type: "trap", n: "跟風", d: "陷阱：有玩家以行動牌抽取 2 張以上時，你也抽取 2 張", c: 3 },
    recycle: { type: "trap", n: "撿便宜", d: "陷阱：有玩家被迫棄牌時，棄置的牌改為交到你手上", c: 3 },
    nope: { type: "counter", n: "不要！", d: "反制：抵銷 1 張行動牌、陷阱或反制牌", c: 7 },
    defuse: { type: "counter", n: "拆陷阱", d: "反制：抵銷 1 個陷阱，你再抽取 1 張", c: 3 },
    mine: { type: "counter", n: "這是我的", d: "反制：抵銷 1 張行動牌，並將該牌收入你的手牌", c: 3 },
  };
  Room.modes.muffin = {
    name: "吸爆鬆餅", minPlayers: 2, needsSongs: false,
    start: function (room) {
      var ms = room.ms, deck = [], k = 0;
      if (room.players.length > 6) fail("吸爆鬆餅最多 6 位玩家");
      Object.keys(MF_CARDS).forEach(function (key) { for (var i = 0; i < MF_CARDS[key].c; i++) deck.push({ id: "m" + (k++), k: key }); });
      ms.deck = shuffle(deck); ms.discard = [];
      ms.order = shuffle(room.players.map(function (p) { return p.id; }));
      ms.hands = {}; ms.traps = {}; ms.muffin = {}; ms.sleep = {};
      ms.order.forEach(function (id) { ms.hands[id] = []; ms.traps[id] = []; });
      for (var r = 0; r < MF.start; r++) ms.order.forEach(function (id) { ms.hands[id].push(ms.deck.pop()); });
      ms.dir = 1; ms.turnNo = 0; ms.queue = []; ms.stack = null; ms.last = null; ms.rps = null; ms.peek = null;
      ms.turn = ms.order[0];
      room.addLog("吸爆鬆餅開始。手牌剛好 10 張並保持到自己的下一回合即獲勝");
      bannerOf(room, "吸爆鬆餅", "手牌剛好 10 張即進入鬆餅時間，保持一輪即獲勝。");
      this.score(room);
      this.beginTurn(room);
    },
    score: function (room) { var ms = room.ms; ms.order.forEach(function (id) { room.scores[id] = ms.hands[id].length; }); },
    info: function (c) { return MF_CARDS[c.k]; },
    say: function (room, text) { room.ms.last = { text: text, seq: ((room.ms.last && room.ms.last.seq) || 0) + 1 }; room.addLog(text); },
    draw: function (ms, id, n) {
      var got = 0;
      for (var i = 0; i < n; i++) {
        if (!ms.deck.length) { ms.deck = shuffle(ms.discard); ms.discard = []; }
        if (!ms.deck.length) break;
        ms.hands[id].push(ms.deck.pop()); got++;
      }
      return got;
    },
    takeRandom: function (ms, from, to, n) {
      var got = 0;
      for (var i = 0; i < n && ms.hands[from].length; i++) {
        var c = ms.hands[from].splice(Math.floor(Math.random() * ms.hands[from].length), 1)[0];
        ms.hands[to].push(c); got++;
      }
      return got;
    },
    // 被迫丟牌：有「撿便宜」陷阱的人會收走這些牌
    forceDiscard: function (room, id, cards) {
      var ms = room.ms, self = this;
      if (!cards.length) return;
      var owner = ms.order.filter(function (o) { return o !== id && ms.traps[o].some(function (t) { return t.k === "recycle"; }); })[0];
      if (owner) {
        var t = ms.traps[owner].filter(function (x) { return x.k === "recycle"; })[0];
        ms.traps[owner] = ms.traps[owner].filter(function (x) { return x !== t; });
        ms.discard.push(t);
        ms.hands[owner] = ms.hands[owner].concat(cards);
        self.say(room, "陷阱「撿便宜」：" + name(room, owner) + " 取得了 " + name(room, id) + " 棄置的 " + cards.length + " 張");
      } else ms.discard = ms.discard.concat(cards);
    },
    trigger: function (room, owner, key, vs) {
      var ms = room.ms, t = ms.traps[owner].filter(function (x) { return x.k === key; })[0];
      if (!t) return null;
      ms.traps[owner] = ms.traps[owner].filter(function (x) { return x !== t; });
      return { kind: "trap", card: t, by: owner, vs: vs };
    },
    stolen: function (room, victim, thief) {
      var it = this.trigger(room, victim, "revenge", thief);
      if (it) room.ms.queue.push(it);
    },
    beginTurn: function (room) {
      var ms = room.ms;
      ms.turnNo++;
      room.qIdx = ms.turnNo;
      if (ms.muffin[ms.turn] && ms.hands[ms.turn].length === 10) {
        room.clearTimer();
        this.score(room);
        finish(room, name(room, ms.turn) + " 保持一輪後手牌仍剛好 10 張，鬆餅時間成立，獲勝 🧁");
        room.winnerId = ms.turn;
        return;
      }
      ms.trapSet = false; ms.stack = null; ms.rps = null; ms.peek = null;
      ms.step = "turn";
      room.setTimer(MF.turn * 1000, "p_turn");
    },
    nextTurn: function (room) {
      var ms = room.ms, n = ms.order.length, i = ms.order.indexOf(ms.turn);
      var nx = ms.order[(((i + ms.dir) % n) + n) % n];
      if (ms.sleep[nx]) { delete ms.sleep[nx]; this.say(room, name(room, nx) + " 睡著了，跳過本回合"); nx = ms.order[(((ms.order.indexOf(nx) + ms.dir) % n) + n) % n]; }
      ms.turn = nx;
      this.beginTurn(room);
    },
    checkMuffin: function (room) {
      var ms = room.ms, self = this;
      ms.order.forEach(function (id) {
        var ten = ms.hands[id].length === 10;
        if (ten && !ms.muffin[id]) {
          ms.muffin[id] = true;
          bannerOf(room, "鬆餅時間！🧁", name(room, id) + " 手牌剛好 10 張，保持到他的下一回合即獲勝");
          self.say(room, name(room, id) + "：「鬆餅時間！」");
          ms.order.forEach(function (o) { if (o !== id) { var it = self.trigger(room, o, "thief", id); if (it) ms.queue.push(it); } });
        } else if (!ten && ms.muffin[id]) ms.muffin[id] = false;
      });
      this.score(room);
    },
    act: function (room, pid, a, d) {
      var ms = room.ms, self = this, hand = ms.hands[pid];
      var card = hand ? hand.filter(function (c) { return c.id === d.card; })[0] : null;
      if (a === "counter") {
        if (ms.step !== "counter") fail("目前沒有可反制的牌");
        if (!card || this.info(card).type !== "counter") fail("這不是反制牌");
        var top = ms.stack[ms.stack.length - 1];
        if (card.k === "defuse" && top.kind !== "trap") fail("拆陷阱只能反制陷阱");
        if (card.k === "mine" && top.kind !== "action") fail("「這是我的」只能反制行動牌");
        ms.hands[pid] = hand.filter(function (c) { return c !== card; });
        ms.stack.push({ kind: "counter", card: card, by: pid });
        ms.lastPlay = { kind: "counter", card: card, by: pid, target: top ? top.by : null };
        this.say(room, name(room, pid) + " 打出反制「" + this.info(card).n + "」！");
        this.checkMuffin(room);
        return room.setTimer(MF.window * 1000, "p_window");
      }
      if (a === "rps") {
        if (ms.step !== "rps" || (pid !== ms.rps.a && pid !== ms.rps.b)) fail("目前不是你猜拳");
        if (["r", "p", "s"].indexOf(d.v) < 0) fail("請出剪刀、石頭或布");
        ms.rps.picks[pid] = d.v;
        if (ms.rps.picks[ms.rps.a] && ms.rps.picks[ms.rps.b]) return this.rpsDone(room);
        return;
      }
      if (a === "peek") {
        if (ms.step !== "peek" || pid !== ms.peek.by) fail("目前不是你選牌");
        return this.peekDone(room, d.card);
      }
      if (ms.step !== "turn" || pid !== ms.turn) fail("尚未輪到你");
      if (a === "trap") {
        if (ms.trapSet) fail("每回合只能蓋一張陷阱");
        if (!card || this.info(card).type !== "trap") fail("這不是陷阱牌");
        ms.hands[pid] = hand.filter(function (c) { return c !== card; });
        if (ms.traps[pid].length >= 3) ms.discard.push(ms.traps[pid].shift());
        ms.traps[pid].push(card);
        ms.trapSet = true;
        this.say(room, name(room, pid) + " 蓋上 1 張陷阱");
        this.checkMuffin(room);
        return;
      }
      if (a === "draw") {
        this.draw(ms, pid, 1);
        this.say(room, name(room, pid) + " 抽取 1 張");
        this.checkMuffin(room);
        return this.continueQueue(room);
      }
      if (a === "play") {
        if (!card || this.info(card).type !== "action") fail("這不是行動牌");
        var info = this.info(card), target = null;
        if (info.tgt) {
          target = d.target;
          if (target === pid || ms.order.indexOf(target) < 0) fail("請選擇一位玩家");
        }
        ms.hands[pid] = hand.filter(function (c) { return c !== card; });
        ms.stack = [{ kind: "action", card: card, by: pid, target: target }];
        ms.lastPlay = { kind: "action", card: card, by: pid, target: target || null };
        this.say(room, name(room, pid) + " 打出「" + info.n + "」" + (target ? "，指定 " + name(room, target) : ""));
        if (target) { var mir = this.trigger(room, target, "mirror", pid); if (mir) { ms.stack.push(mir); this.say(room, name(room, target) + " 翻開陷阱「照妖鏡」"); } }
        this.checkMuffin(room);
        ms.step = "counter";
        return room.setTimer(MF.window * 1000, "p_window");
      }
      fail("無效的操作");
    },
    // 反制時間結束：由上往下結算，每張有效的反制擋掉它下面那張
    resolveStack: function (room) {
      var ms = room.ms, st = ms.stack, dead = {}, self = this;
      for (var i = st.length - 1; i >= 0; i--) {
        if (dead[i]) continue;
        var it = st[i];
        if (it.kind === "counter" && i > 0) {
          dead[i - 1] = true;
          if (it.card.k === "defuse") this.draw(ms, it.by, 1);
          if (it.card.k === "mine" && st[i - 1].kind === "action") st[i - 1].mineBy = it.by;
        }
      }
      st.forEach(function (it, i) {
        if (it.kind === "counter" || (it.kind === "trap" && (dead[i] || it.card.k === "mirror"))) ms.discard.push(it.card);
      });
      var base = st[0];
      if (dead[0]) {
        if (base.mineBy) { ms.hands[base.mineBy].push(base.card); this.say(room, name(room, base.mineBy) + " 反制「" + this.info(base.card).n + "」，並將它收入手牌"); }
        else { if (base.kind === "action") ms.discard.push(base.card); this.say(room, "「" + this.info(base.card).n + "」被反制"); }
        ms.stack = null;
        this.checkMuffin(room);
        return this.continueQueue(room);
      }
      var mirrored = st.some(function (it, i) { return it.kind === "trap" && it.card.k === "mirror" && !dead[i]; });
      ms.stack = null;
      if (base.kind === "action") {
        ms.discard.push(base.card);
        var by = base.by, target = mirrored ? base.by : base.target;
        if (mirrored) this.say(room, "照妖鏡生效：「" + this.info(base.card).n + "」作用在 " + name(room, by) + " 自己身上");
        return this.doAction(room, base.card.k, by, target);
      }
      return this.doTrap(room, base);
    },
    doAction: function (room, k, by, target) {
      var ms = room.ms, self = this, n = ms.order.length, sizes;
      var self2 = target === by;
      if (k === "steal1") { if (!self2 && this.takeRandom(ms, target, by, 1)) { this.say(room, name(room, by) + " 從 " + name(room, target) + " 處搶奪 1 張"); this.stolen(room, target, by); } }
      else if (k === "draw2") { this.draw(ms, by, 2); this.say(room, name(room, by) + " 抽取 2 張"); this.drewMany(room, by); }
      else if (k === "give2") { if (!self2) { var g = this.takeRandom(ms, by, target, 2); this.say(room, name(room, by) + " 將 " + g + " 張交給 " + name(room, target)); } }
      else if (k === "swap") { if (!self2) { var t = ms.hands[by]; ms.hands[by] = ms.hands[target]; ms.hands[target] = t; this.say(room, name(room, by) + " 和 " + name(room, target) + " 交換了手牌"); } }
      else if (k === "passall") {
        var old = ms.order.map(function (id) { return ms.hands[id]; });
        ms.order.forEach(function (id, i) { ms.hands[ms.order[(((i + ms.dir) % n) + n) % n]] = old[i]; });
        this.say(room, "大風吹：所有玩家將手牌傳給下一位");
      } else if (k === "halve") {
        var max = Math.max.apply(null, ms.order.map(function (id) { return ms.hands[id].length; }));
        ms.order.forEach(function (id) {
          if (ms.hands[id].length !== max || !max) return;
          var cnt = Math.floor(max / 2), out = shuffle(ms.hands[id]).slice(0, cnt);
          ms.hands[id] = ms.hands[id].filter(function (c) { return out.indexOf(c) < 0; });
          self.say(room, name(room, id) + " 手牌最多，棄置 " + cnt + " 張");
          self.forceDiscard(room, id, out);
        });
      } else if (k === "discard2") {
        var out2 = shuffle(ms.hands[target]).slice(0, 2);
        ms.hands[target] = ms.hands[target].filter(function (c) { return out2.indexOf(c) < 0; });
        this.say(room, name(room, target) + " 棄置 " + out2.length + " 張");
        this.forceDiscard(room, target, out2);
      } else if (k === "reset") {
        var all = ms.hands[target];
        ms.hands[target] = [];
        this.say(room, name(room, target) + " 棄置全部 " + all.length + " 張，重新抽取 3 張");
        this.forceDiscard(room, target, all);
        this.draw(ms, target, 3);
        this.drewMany(room, target);
      } else if (k === "reverse") { ms.dir *= -1; this.draw(ms, by, 1); this.say(room, "改變方向" + name(room, by) + " 再抽取 1 張"); }
      else if (k === "rps") {
        if (!self2) {
          ms.rps = { a: by, b: target, picks: {} };
          ms.step = "rps";
          this.checkMuffin(room);
          return room.setTimer(MF.mini * 1000, "p_mini");
        }
      } else if (k === "peek") {
        if (!self2 && ms.hands[target].length) {
          ms.peek = { by: by, target: target };
          ms.step = "peek";
          this.checkMuffin(room);
          return room.setTimer(MF.mini * 1000, "p_mini");
        }
      } else if (k === "robin") {
        sizes = ms.order.map(function (id) { return ms.hands[id].length; });
        var hi = ms.order[sizes.indexOf(Math.max.apply(null, sizes))], lo = ms.order[sizes.indexOf(Math.min.apply(null, sizes))];
        if (hi !== lo) { var got = this.takeRandom(ms, hi, lo, 2); this.say(room, name(room, lo) + " 從 " + name(room, hi) + " 處取得 " + got + " 張"); if (got) this.stolen(room, hi, lo); }
      } else if (k === "skip") {
        var nx = ms.order[(((ms.order.indexOf(by) + ms.dir) % n) + n) % n];
        ms.sleep[nx] = true;
        this.draw(ms, by, 1);
        this.say(room, name(room, nx) + " 下一回合須睡覺，" + name(room, by) + " 抽取 1 張");
      } else if (k === "alldraw") { ms.order.forEach(function (id) { self.draw(ms, id, 1); }); this.say(room, "見者有份：所有玩家各抽取 1 張"); }
      this.checkMuffin(room);
      return this.continueQueue(room);
    },
    drewMany: function (room, who) {
      var ms = room.ms, self = this;
      ms.order.forEach(function (o) { if (o !== who) { var it = self.trigger(room, o, "copycat", who); if (it) ms.queue.push(it); } });
    },
    doTrap: function (room, it) {
      var ms = room.ms, k = it.card.k;
      ms.discard.push(it.card);
      if (k === "revenge") { var g = this.takeRandom(ms, it.vs, it.by, 2); this.say(room, "陷阱「以牙還牙」：" + name(room, it.by) + " 從 " + name(room, it.vs) + " 處搶回 " + g + " 張"); }
      else if (k === "thief") { var g2 = this.takeRandom(ms, it.vs, it.by, 1); this.say(room, "陷阱「鬆餅小偷」：" + name(room, it.by) + " 從 " + name(room, it.vs) + " 處搶奪 " + g2 + " 張"); }
      else if (k === "copycat") { this.draw(ms, it.by, 2); this.say(room, "陷阱「跟風」：" + name(room, it.by) + " 也抽取 2 張"); }
      this.checkMuffin(room);
      return this.continueQueue(room);
    },
    // 還有被觸發的陷阱就一個一個處理（每個都可以被反制），處理完換下一位
    continueQueue: function (room) {
      var ms = room.ms;
      if (room.status !== "playing") return;
      if (ms.queue.length) {
        var it = ms.queue.shift();
        ms.stack = [it];
        ms.lastPlay = { kind: "trap", card: it.card, by: it.by, target: it.vs || null };
        this.say(room, name(room, it.by) + " 的陷阱「" + this.info(it.card).n + "」被觸發");
        ms.step = "counter";
        return room.setTimer(MF.window * 1000, "p_window");
      }
      this.nextTurn(room);
    },
    rpsDone: function (room) {
      var ms = room.ms, R = ms.rps, pa = R.picks[R.a], pb = R.picks[R.b];
      var nm = { r: "石頭", p: "布", s: "剪刀" }, beats = { r: "s", p: "r", s: "p" };
      R.done = { a: pa, b: pb };
      if (pa === pb) this.say(room, "猜拳：" + name(room, R.a) + " 出" + nm[pa] + "、" + name(room, R.b) + " 出" + nm[pb] + "，平手");
      else {
        var w = beats[pa] === pb ? R.a : R.b, l = w === R.a ? R.b : R.a;
        var g = this.takeRandom(ms, l, w, 2);
        this.say(room, "猜拳：" + name(room, R.a) + " 出" + nm[pa] + "、" + name(room, R.b) + " 出" + nm[pb] + "，" + name(room, w) + " 獲勝，搶奪 " + g + " 張");
        if (g) this.stolen(room, l, w);
      }
      ms.lastRps = R;
      ms.rps = null;
      this.checkMuffin(room);
      return this.continueQueue(room);
    },
    peekDone: function (room, cardId) {
      var ms = room.ms, P = ms.peek, h = ms.hands[P.target];
      var c = h.filter(function (x) { return x.id === cardId; })[0] || h[Math.floor(Math.random() * h.length)];
      ms.hands[P.target] = h.filter(function (x) { return x !== c; });
      ms.hands[P.by].push(c);
      this.say(room, name(room, P.by) + " 查看了 " + name(room, P.target) + " 的手牌，搶奪 1 張");
      ms.peek = null;
      this.stolen(room, P.target, P.by);
      this.checkMuffin(room);
      return this.continueQueue(room);
    },
    timer: function (room, kind) {
      var ms = room.ms;
      if (kind === "p_turn" && ms.step === "turn") { this.say(room, name(room, ms.turn) + " 時間到，自動抽取 1 張"); return this.act(room, ms.turn, "draw", {}); }
      if (kind === "p_window" && ms.step === "counter") return this.resolveStack(room);
      if (kind === "p_mini") {
        if (ms.step === "rps") { ["a", "b"].forEach(function (k) { var id = ms.rps[k]; if (!ms.rps.picks[id]) ms.rps.picks[id] = pick(["r", "p", "s"]); }); return this.rpsDone(room); }
        if (ms.step === "peek") return this.peekDone(room, null);
      }
    },
    view: function (room, pid) {
      var ms = room.ms, self = this, counts = {}, traps = {};
      ms.order.forEach(function (id) { counts[id] = ms.hands[id].length; traps[id] = ms.traps[id].length; });
      var card = function (c) { var i = self.info(c); return { id: c.id, k: c.k, type: i.type, n: i.n, d: i.d, tgt: !!i.tgt }; };
      var top = ms.stack ? ms.stack[ms.stack.length - 1] : null;
      var myCounters = ms.step === "counter" ? (ms.hands[pid] || []).filter(function (c) {
        if (c.k === "nope") return true;
        if (c.k === "defuse") return top && top.kind === "trap";
        if (c.k === "mine") return top && top.kind === "action";
        return false;
      }).map(function (c) { return c.id; }) : [];
      return {
        kind: "muffin", step: ms.step, order: ms.order, turn: ms.turn, dir: ms.dir, trapSet: ms.trapSet,
        hand: (ms.hands[pid] || []).map(card), counts: counts, traps: traps, myTraps: (ms.traps[pid] || []).map(card),
        muffin: ms.muffin, sleep: ms.sleep, deckCount: ms.deck.length,
        stack: ms.stack ? ms.stack.map(function (it) { return { kind: it.kind, by: it.by, target: it.target || it.vs || null, card: card(it.card) }; }) : null,
        myCounters: myCounters, windowEnds: ms.step === "counter" ? room.timerEndsAt : null,
        lastPlay: ms.lastPlay ? { kind: ms.lastPlay.kind, by: ms.lastPlay.by, target: ms.lastPlay.target || null, card: card(ms.lastPlay.card) } : null,
        rps: ms.rps ? { a: ms.rps.a, b: ms.rps.b, mine: ms.rps.picks[pid] || null, inIt: pid === ms.rps.a || pid === ms.rps.b } : null,
        peek: ms.peek ? { by: ms.peek.by, target: ms.peek.target, cards: pid === ms.peek.by ? ms.hands[ms.peek.target].map(card) : null } : null,
        last: ms.last, cards: MF_CARDS,
        progress: "第 " + ms.turnNo + " 回合",
      };
    },
  };

  // ═════════ 化妝舞會（Mascarade）═════════
  // 每人 6 金幣、一張面具。一開始大家看過所有人的面具後蓋起來，之後面具會被換來換去。
  // 輪到你三選一：交換（或假裝交換）面具、偷看自己的面具、宣告「我是 X」。
  // 宣告後其他人依序可以喊「我才是 X」；有人喊就全部翻開，真的那位用能力，說謊的人各付 1 金幣給法院。
  // 先到 13 金幣的人贏；有人金幣歸零時，最有錢的人贏。前 4 個回合只能交換。
  var MQ = { turn: 45, claim: 12, reveal: 4.5, ask: 20, coins: 6, goal: 13 };
  var MQ_MASKS = {
    king: { n: "國王", e: "👑", d: "從銀行取得 3 枚金幣" },
    queen: { n: "皇后", e: "👸", d: "從銀行取得 2 枚金幣" },
    judge: { n: "法官", e: "⚖️", d: "取得法院中的所有金幣（本次罰金之後才支付）" },
    bishop: { n: "主教", e: "⛪", d: "從金幣最多的其他玩家搶奪 2 枚金幣（同數時自行選擇）" },
    thief: { n: "小偷", e: "🦝", d: "從左右兩側的玩家各搶奪 1 枚金幣" },
    witch: { n: "女巫", e: "🧙‍♀️", d: "可以與任一位玩家交換全部金幣" },
    spy: { n: "間諜", e: "🕵️", d: "查看自己和另一張面具，再決定是否交換" },
    fool: { n: "弄臣", e: "🃏", d: "取得 1 枚金幣，再交換（或假裝交換）另外兩位玩家的面具" },
    cheat: { n: "騙子", e: "🎭", d: "持有 10 枚金幣以上時直接獲勝" },
    inquisitor: { n: "審判官", e: "🔍", d: "指定一位玩家說出自己的面具，說錯時須支付你 4 枚金幣" },
    widow: { n: "寡婦", e: "🖤", d: "從銀行取得金幣，補足到 10 枚金幣" },
    peasant: { n: "農夫", e: "🌾", d: "取得 1 枚金幣；兩位農夫同時現身時各取得 2 枚金幣" },
  };
  // 經典組合：3～5 人時多出來的面具蓋在中間，也可以被拿來交換
  var MQ_SETS = {
    3: ["king", "queen", "judge", "spy", "fool", "bishop"],
    4: ["king", "queen", "judge", "spy", "thief", "bishop"],
    5: ["king", "queen", "judge", "thief", "bishop", "witch"],
    6: ["king", "queen", "judge", "thief", "bishop", "witch"],
    7: ["king", "queen", "judge", "thief", "bishop", "witch", "spy"],
    8: ["king", "queen", "judge", "bishop", "thief", "witch", "peasant", "peasant"],
  };
  function mqRandomSet(n) {
    var size = Math.max(6, n), pool = shuffle(["king", "queen", "bishop", "thief", "witch", "spy", "fool", "cheat", "inquisitor", "widow", "peasant2"]);
    var set = ["judge"], money = 0;
    pool.forEach(function (k) {
      var need = k === "peasant2" ? 2 : 1;
      if (set.length + need > size) return;
      if (k === "peasant2") set.push("peasant", "peasant"); else set.push(k);
      if (k === "king" || k === "queen" || k === "widow" || k === "peasant2") money++;
    });
    if (!money) { set.pop(); set.push("king"); }
    while (set.length < size) set.push(set.indexOf("queen") < 0 ? "queen" : "king");
    return set;
  }
  Room.modes.masq = {
    name: "化妝舞會", minPlayers: 3, needsSongs: false,
    start: function (room) {
      var ms = room.ms, n = room.players.length;
      if (n > 8) fail("化妝舞會最多 8 位玩家");
      ms.order = shuffle(room.players.map(function (p) { return p.id; }));
      ms.setKeys = room.settings.masqSet === "random" ? mqRandomSet(n) : MQ_SETS[n].slice();
      var deck = shuffle(ms.setKeys.slice());
      ms.card = {}; ms.memo = {}; ms.coins = {};
      ms.order.forEach(function (id) { ms.card[id] = deck.shift(); ms.coins[id] = MQ.coins; ms.memo[id] = { mask: ms.card[id], fresh: true }; });
      ms.center = deck.map(function (k, i) { ms.card["c" + i] = k; return "c" + i; });
      ms.court = 0; ms.turnNo = 0; ms.goal = MQ.goal;
      ms.turn = ms.order[0];
      ms.claim = null; ms.reveal = null; ms.ask = null; ms.queue = []; ms.fines = [];
      ms.shown = {}; // 面具被翻開、大家都知道是誰的人：輪到他時只能交換（或假裝交換），面具被動過之後就解除
      ms.opening = true; // 一開始大家都看得到所有面具
      ms.last = null;
      this.score(room);
      room.addLog("化妝舞會開始，本局面具：" + ms.setKeys.map(function (k) { return MQ_MASKS[k].n; }).join("、") + (ms.center.length ? "（" + ms.center.length + " 張蓋在中間）" : ""));
      bannerOf(room, "化妝舞會", "記住所有玩家的面具，稍後面具會蓋起來並開始交換");
      ms.step = "opening";
      room.setTimer(9000, "p_open");
    },
    score: function (room) { var ms = room.ms; ms.order.forEach(function (id) { room.scores[id] = ms.coins[id]; }); },
    say: function (room, text) { var ms = room.ms; ms.last = { text: text, seq: ((ms.last && ms.last.seq) || 0) + 1 }; room.addLog(text); },
    slotName: function (room, slot) { return slot.charAt(0) === "c" && room.ms.card[slot] !== undefined && room.ms.center.indexOf(slot) >= 0 ? "中間第 " + (Number(slot.slice(1)) + 1) + " 張" : name(room, slot); },
    beginTurn: function (room) {
      var ms = room.ms;
      ms.turnNo++;
      room.qIdx = ms.turnNo;
      ms.step = "turn"; ms.claim = null; ms.reveal = null; ms.ask = null;
      room.setTimer(MQ.turn * 1000, "p_turn");
    },
    nextTurn: function (room) {
      var ms = room.ms;
      if (this.checkEnd(room)) return;
      ms.turn = ms.order[(ms.order.indexOf(ms.turn) + 1) % ms.order.length];
      this.beginTurn(room);
    },
    checkEnd: function (room) {
      var ms = room.ms, self = this;
      this.score(room);
      var broke = ms.order.filter(function (id) { return ms.coins[id] <= 0; });
      var rich = ms.order.filter(function (id) { return ms.coins[id] >= ms.goal; });
      if (!broke.length && !rich.length) return false;
      var max = Math.max.apply(null, ms.order.map(function (id) { return ms.coins[id]; }));
      var tops = ms.order.filter(function (id) { return ms.coins[id] === max; });
      finish(room, (rich.length ? name(room, rich[0]) + " 達到 " + ms.goal + " 枚金幣，" : name(room, broke[0]) + " 的金幣歸零，") + tops.map(function (id) { return name(room, id); }).join("、") + " 金幣最多（" + max + " 枚金幣），獲勝");
      room.winnerId = tops[0];
      ms.step = "over";
      return true;
    },
    // 有人換過你的面具（或可能換過），你就不確定自己是誰了；大家也不再確定，所以解除「只能交換」
    blur: function (ms, slot) { if (ms.memo[slot]) ms.memo[slot].fresh = false; if (ms.shown) delete ms.shown[slot]; },
    // 面具翻開給大家看過：輪到他時只能交換
    show: function (ms, id) { ms.shown = ms.shown || {}; ms.shown[id] = true; },
    mustSwap: function (ms, id) { return ms.turnNo <= 4 || !!(ms.shown && ms.shown[id]); },
    swapWhy: function (ms, id) { return ms.turnNo <= 4 ? "前 4 個回合只能交換" : ms.shown && ms.shown[id] ? "身分已公開，只能交換" : ""; },
    swapSlots: function (ms, a, b) { var t = ms.card[a]; ms.card[a] = ms.card[b]; ms.card[b] = t; },
    isSlot: function (ms, s) { return ms.order.indexOf(s) >= 0 || ms.center.indexOf(s) >= 0; },
    gain: function (room, id, n) { room.ms.coins[id] += n; },
    take: function (room, from, to, n) { var ms = room.ms, k = Math.min(n, ms.coins[from]); ms.coins[from] -= k; ms.coins[to] += k; return k; },
    act: function (room, pid, a, d) {
      var ms = room.ms, self = this;
      if (a === "claim") {
        if (ms.step !== "claim" || ms.claim.queue[ms.claim.qi] !== pid) fail("尚未輪到你");
        if (d.yes) { ms.claim.claimers.push(pid); this.say(room, name(room, pid) + "：「不，我才是" + MQ_MASKS[ms.claim.mask].n + "！」"); }
        ms.claim.qi++;
        return this.nextClaimer(room);
      }
      if (a === "ans") return this.answer(room, pid, d);
      if (ms.step !== "turn" || pid !== ms.turn) fail("尚未輪到你");
      if (a === "swap") {
        var t = d.target;
        if (!this.isSlot(ms, t) || t === pid) fail("請選擇一位玩家或中間的面具");
        if (d.swap) this.swapSlots(ms, pid, t);
        if (d.swap) this.blur(ms, pid);
        if (ms.shown) delete ms.shown[pid]; // 換過（或假裝換過）之後，大家就不確定了
        this.blur(ms, t);
        this.say(room, name(room, pid) + " 將自己和" + this.slotName(room, t) + "的面具拿到桌下，交換（或假裝交換）");
        return this.nextTurn(room);
      }
      if (ms.turnNo <= 4) fail("前 4 個回合只能交換面具");
      if (ms.shown && ms.shown[pid]) fail("你的面具剛翻開公開過，本回合只能交換面具");
      if (a === "look") {
        ms.memo[pid] = { mask: ms.card[pid], fresh: true };
        this.say(room, name(room, pid) + " 查看了自己的面具");
        return this.nextTurn(room);
      }
      if (a === "announce") {
        if (ms.setKeys.indexOf(d.mask) < 0) fail("本局沒有這個面具");
        ms.claim = { mask: d.mask, by: pid, claimers: [], qi: 0, queue: [] };
        for (var i = 1; i < ms.order.length; i++) ms.claim.queue.push(ms.order[(ms.order.indexOf(pid) + i) % ms.order.length]);
        this.say(room, name(room, pid) + "：「我是" + MQ_MASKS[d.mask].n + "！」");
        return this.nextClaimer(room);
      }
      fail("無效的操作");
    },
    nextClaimer: function (room) {
      var ms = room.ms, C = ms.claim;
      if (C.qi < C.queue.length) { ms.step = "claim"; return room.setTimer(MQ.claim * 1000, "p_claim"); }
      if (!C.claimers.length) {
        this.say(room, "沒有人質疑，" + name(room, C.by) + " 以" + MQ_MASKS[C.mask].n + "的身分行動");
        ms.queue = [{ pid: C.by, mask: C.mask }]; ms.fines = []; ms.peasants = 0;
        return this.runQueue(room);
      }
      var all = [C.by].concat(C.claimers), cards = {}, self = this;
      all.forEach(function (id) { cards[id] = ms.card[id]; ms.memo[id] = { mask: ms.card[id], fresh: true }; self.show(ms, id); });
      var truth = all.filter(function (id) { return ms.card[id] === C.mask; });
      ms.reveal = { mask: C.mask, cards: cards, truth: truth, liars: all.filter(function (id) { return truth.indexOf(id) < 0; }) };
      this.say(room, "所有玩家翻開面具：" + all.map(function (id) { return name(room, id) + " 是" + MQ_MASKS[cards[id]].n; }).join("、"));
      ms.queue = truth.map(function (id) { return { pid: id, mask: C.mask }; });
      ms.fines = ms.reveal.liars.slice();
      ms.peasants = C.mask === "peasant" && truth.length === 2 ? 2 : 0;
      ms.step = "reveal";
      room.setTimer(MQ.reveal * 1000, "p_reveal");
    },
    // 依序執行能力；需要做選擇時停下來問
    runQueue: function (room) {
      var ms = room.ms;
      while (ms.queue.length) {
        var it = ms.queue.shift();
        if (this.power(room, it.pid, it.mask)) return;
        if (room.status !== "playing") return;
      }
      var self = this;
      ms.fines.forEach(function (id) { if (ms.coins[id] > 0) { ms.coins[id]--; ms.court++; } });
      if (ms.fines.length) this.say(room, ms.fines.map(function (id) { return name(room, id); }).join("、") + " 說謊，各支付 1 枚金幣至法院");
      ms.fines = [];
      this.nextTurn(room);
    },
    ask: function (room, pid, kind, extra) {
      var ms = room.ms;
      ms.ask = Object.assign({ pid: pid, kind: kind }, extra || {});
      ms.step = "ask";
      room.setTimer(MQ.ask * 1000, "p_ask");
      return true;
    },
    // 回傳 true 表示要等玩家選擇
    power: function (room, pid, mask) {
      var ms = room.ms, self = this, N = MQ_MASKS[mask].n;
      var others = ms.order.filter(function (id) { return id !== pid; });
      if (mask === "king") { this.gain(room, pid, 3); this.say(room, N + "：" + name(room, pid) + " 取得 3 枚金幣"); }
      else if (mask === "queen") { this.gain(room, pid, 2); this.say(room, N + "：" + name(room, pid) + " 取得 2 枚金幣"); }
      else if (mask === "judge") { var c = ms.court; ms.court = 0; this.gain(room, pid, c); this.say(room, N + "：" + name(room, pid) + " 取得法院的 " + c + " 枚金幣"); }
      else if (mask === "bishop") {
        var max = Math.max.apply(null, others.map(function (id) { return ms.coins[id]; }));
        var rich = others.filter(function (id) { return ms.coins[id] === max; });
        if (rich.length > 1) return this.ask(room, pid, "bishop", { mask: mask, choices: rich });
        var k = this.take(room, rich[0], pid, 2);
        this.say(room, N + "：" + name(room, pid) + " 從金幣最多的 " + name(room, rich[0]) + " 處搶奪 " + k + " 枚金幣");
      } else if (mask === "thief") {
        var i = ms.order.indexOf(pid), L = ms.order[(i + ms.order.length - 1) % ms.order.length], R = ms.order[(i + 1) % ms.order.length];
        var got = this.take(room, L, pid, 1) + (R !== L ? this.take(room, R, pid, 1) : 0);
        this.say(room, N + "：" + name(room, pid) + " 從左右兩側的玩家搶奪 " + got + " 枚金幣");
      } else if (mask === "witch") return this.ask(room, pid, "witch", { mask: mask, choices: others });
      else if (mask === "spy") return this.ask(room, pid, "spy", { mask: mask, choices: others.concat(ms.center) });
      else if (mask === "fool") { this.gain(room, pid, 1); if (others.length >= 2) return this.ask(room, pid, "fool", { mask: mask, choices: others }); this.say(room, N + "：" + name(room, pid) + " 取得 1 枚金幣"); }
      else if (mask === "cheat") {
        if (ms.coins[pid] >= 10) {
          this.score(room);
          finish(room, N + "：" + name(room, pid) + " 有 " + ms.coins[pid] + " 枚金幣，直接獲勝");
          room.winnerId = pid; ms.step = "over";
          return true;
        }
        this.say(room, N + "：" + name(room, pid) + " 的金幣未達 10，沒有效果");
      } else if (mask === "inquisitor") return this.ask(room, pid, "inquisitor", { mask: mask, choices: others });
      else if (mask === "widow") { var need = Math.max(0, 10 - ms.coins[pid]); this.gain(room, pid, need); this.say(room, N + "：" + name(room, pid) + " 取得 " + need + " 枚金幣，補足到 10"); }
      else if (mask === "peasant") { var p = ms.peasants === 2 ? 2 : 1; this.gain(room, pid, p); this.say(room, N + "：" + name(room, pid) + " 取得 " + p + " 枚金幣"); }
      this.score(room);
      return false;
    },
    answer: function (room, pid, d) {
      var ms = room.ms, A = ms.ask, self = this;
      if (ms.step !== "ask" || !A || A.pid !== pid) fail("目前不需要你選擇");
      var N = MQ_MASKS[A.mask].n;
      if (A.kind === "bishop") {
        if (A.choices.indexOf(d.target) < 0) fail("請選擇一位金幣最多的玩家");
        var k = this.take(room, d.target, pid, 2);
        this.say(room, N + "：" + name(room, pid) + " 從 " + name(room, d.target) + " 處搶奪 " + k + " 枚金幣");
      } else if (A.kind === "witch") {
        if (d.target) {
          if (A.choices.indexOf(d.target) < 0) fail("請選擇一位玩家");
          var t = ms.coins[pid]; ms.coins[pid] = ms.coins[d.target]; ms.coins[d.target] = t;
          this.say(room, N + "：" + name(room, pid) + " 和 " + name(room, d.target) + " 交換了全部金幣");
        } else this.say(room, N + "：" + name(room, pid) + " 決定不交換金幣");
      } else if (A.kind === "spy") {
        if (!A.target) {
          if (A.choices.indexOf(d.target) < 0) fail("請選擇一張面具");
          A.target = d.target;
          A.seen = { mine: ms.card[pid], theirs: ms.card[d.target] };
          ms.memo[pid] = { mask: ms.card[pid], fresh: true };
          room.setTimer(MQ.ask * 1000, "p_ask");
          return;
        }
        if (d.swap) { this.swapSlots(ms, pid, A.target); ms.memo[pid] = { mask: ms.card[pid], fresh: true }; }
        if (ms.shown) delete ms.shown[pid];
        this.blur(ms, A.target);
        this.say(room, N + "：" + name(room, pid) + " 查看了自己和" + this.slotName(room, A.target) + "的面具，然後交換（或假裝交換）");
      } else if (A.kind === "fool") {
        var two = listOf(d.targets);
        if (two.length !== 2 || two[0] === two[1] || A.choices.indexOf(two[0]) < 0 || A.choices.indexOf(two[1]) < 0) fail("請選擇兩位其他玩家");
        if (d.swap) this.swapSlots(ms, two[0], two[1]);
        this.blur(ms, two[0]); this.blur(ms, two[1]);
        this.say(room, N + "：" + name(room, pid) + " 取得 1 枚金幣，並把 " + name(room, two[0]) + " 和 " + name(room, two[1]) + " 的面具交換（或假裝交換）");
      } else if (A.kind === "inquisitor") {
        if (!A.target) {
          if (A.choices.indexOf(d.target) < 0) fail("請選擇一位玩家");
          A.target = d.target;
          ms.ask = { pid: d.target, kind: "confess", mask: A.mask, by: pid, choices: ms.setKeys.filter(function (k, i, arr) { return arr.indexOf(k) === i; }) };
          this.say(room, N + "：" + name(room, pid) + " 要 " + name(room, d.target) + " 說出自己的面具");
          room.setTimer(MQ.ask * 1000, "p_ask");
          return;
        }
      } else if (A.kind === "confess") {
        if (A.choices.indexOf(d.mask) < 0) fail("請選擇一個面具");
        var real = ms.card[pid];
        ms.memo[pid] = { mask: real, fresh: true };
        ms.reveal = { mask: d.mask, cards: {}, truth: real === d.mask ? [pid] : [], liars: real === d.mask ? [] : [pid], confess: true };
        ms.reveal.cards[pid] = real;
        this.show(ms, pid);
        if (real === d.mask) this.say(room, name(room, pid) + " 說自己是" + MQ_MASKS[d.mask].n + "，翻開確實是");
        else { var paid = this.take(room, pid, A.by, 4); this.say(room, name(room, pid) + " 說自己是" + MQ_MASKS[d.mask].n + "，翻開卻是" + MQ_MASKS[real].n + "，支付給 " + name(room, A.by) + " " + paid + " 枚金幣"); }
      }
      ms.ask = null;
      this.score(room);
      return this.runQueue(room);
    },
    autoAnswer: function (room) {
      var ms = room.ms, A = ms.ask;
      if (A.kind === "bishop") return this.answer(room, A.pid, { target: pick(A.choices) });
      if (A.kind === "witch") return this.answer(room, A.pid, {});
      if (A.kind === "spy") return this.answer(room, A.pid, A.target ? { swap: false } : { target: pick(A.choices) });
      if (A.kind === "fool") { var two = shuffle(A.choices).slice(0, 2); return this.answer(room, A.pid, { targets: two, swap: false }); }
      if (A.kind === "inquisitor") return this.answer(room, A.pid, { target: pick(A.choices) });
      if (A.kind === "confess") return this.answer(room, A.pid, { mask: ms.memo[A.pid] && ms.memo[A.pid].mask || pick(A.choices) });
    },
    timer: function (room, kind) {
      var ms = room.ms, self = this;
      if (kind === "p_open" && ms.step === "opening") {
        ms.opening = false;
        this.say(room, "面具已蓋上，前 4 個回合只能交換");
        return this.beginTurn(room);
      }
      if (kind === "p_turn" && ms.step === "turn") {
        var targets = ms.order.filter(function (id) { return id !== ms.turn; }).concat(ms.center);
        if (this.mustSwap(ms, ms.turn)) return this.act(room, ms.turn, "swap", { target: pick(targets), swap: false });
        return this.act(room, ms.turn, "look", {});
      }
      if (kind === "p_claim" && ms.step === "claim") return this.act(room, ms.claim.queue[ms.claim.qi], "claim", { yes: false });
      if (kind === "p_reveal" && ms.step === "reveal") return this.runQueue(room);
      if (kind === "p_ask" && ms.step === "ask") return this.autoAnswer(room);
    },
    view: function (room, pid) {
      var ms = room.ms, A = ms.ask, uniq = ms.setKeys.filter(function (k, i, arr) { return arr.indexOf(k) === i; });
      var mineAsk = A && A.pid === pid ? { kind: A.kind, mask: A.mask, choices: A.choices, target: A.target || null, seen: A.kind === "spy" && A.seen ? A.seen : null } : null;
      return {
        kind: "masq", step: ms.step, order: ms.order, turn: ms.turn, coins: ms.coins, court: ms.court, goal: ms.goal,
        masks: MQ_MASKS, setKeys: ms.setKeys, uniq: uniq, center: ms.center,
        open: ms.opening ? ms.card : null,
        memo: ms.memo[pid] || null, mustSwap: this.mustSwap(ms, pid), swapWhy: this.swapWhy(ms, pid),
        claim: ms.claim ? { mask: ms.claim.mask, by: ms.claim.by, claimers: ms.claim.claimers, current: ms.step === "claim" ? ms.claim.queue[ms.claim.qi] : null } : null,
        reveal: ms.reveal && (ms.step === "reveal" || (ms.reveal.confess && ms.step !== "turn")) ? ms.reveal : null,
        ask: A ? { pid: A.pid, kind: A.kind, mask: A.mask } : null, myAsk: mineAsk,
        last: ms.last, progress: "第 " + ms.turnNo + " 回合",
      };
    },
  };

  // ═════════ 魔女的佳釀（Witch's Brew）═════════
  // 每組開始，大家從 12 張角色裡秘密挑 5 張。帶頭的人出一張並喊「我是○○」，
  // 其他人手上有同一張就一定要出：喊「我才是○○！」搶走角色，或說「就這樣吧」拿比較小的好處。
  // 最後喊的人執行完整能力，並帶下一輪。用材料買鍋子（藥水）得分，試管每支 1 分。
  // 某一組結束時，桌上有 4 張以上帶烏鴉的牌，遊戲結束。
  var WB = { pick: 90, lead: 30, follow: 20, ask: 25, pause: 4 };
  var WB_ING = { r: "狼血", w: "蛇毒", g: "藥草汁" };
  var WB_ROLES = {
    wolf: { n: "狼血看守", c: "green", full: "取得 3 份狼血", fav: "取得 1 份狼血" },
    snake: { n: "捕蛇人", c: "green", full: "取得 3 份蛇毒", fav: "取得 1 份蛇毒" },
    herb: { n: "採藥人", c: "green", full: "取得 3 份藥草汁", fav: "取得 1 份藥草汁" },
    alch: { n: "煉金術士", c: "gold", full: "支付 1 份材料，取得 5 個金塊", fav: "支付 1 份材料，取得 2 個金塊" },
    fort: { n: "占卜師", c: "gold", full: "支付 1 個金塊，取得 2 支試管", fav: "支付 1 個金塊，取得 1 支試管" },
    assist: { n: "助手", c: "gold", full: "支付 1 個金塊，取得 3 份任意材料", fav: "支付 1 個金塊，取得 1 份任意材料" },
    wizard: { n: "巫師", c: "blue", stack: "copper", full: "支付材料，購買最上方的銅鍋", fav: "支付材料與 2 個金塊，購買最上方的銅鍋" },
    witch: { n: "女巫", c: "blue", stack: "iron", full: "支付材料，購買最上方的鐵鍋", fav: "支付材料與 2 個金塊，購買最上方的鐵鍋" },
    druid: { n: "德魯伊", c: "blue", stack: "silver", full: "支付材料，購買最上方的銀鍋", fav: "支付材料與 2 個金塊，購買最上方的銀鍋" },
    cutpurse: { n: "扒手", c: "red", full: "其他玩家各繳交 1/3 的金塊至金櫃；集滿時取得金櫃", fav: "本輪少繳 1 個金塊" },
    monk: { n: "乞丐修士", c: "red", full: "其他玩家各繳交 1/4 的材料至藥櫃；集滿時取得藥櫃", fav: "本輪少繳 1 份材料" },
    warlock: { n: "術士", c: "gray", full: "施放最上方的魔咒", fav: "取得 1 個金塊" },
  };
  var WB_KEYS = Object.keys(WB_ROLES);
  var WB_STACKS = { copper: "銅鍋", iron: "鐵鍋", silver: "銀鍋", gold: "金櫃", ing: "藥櫃" };
  // 鍋子由便宜到貴：4 分和 6 分的鍋子有烏鴉（數值依原版規律自行設計）
  function wbCauldrons(main, a, b) {
    return [[2, 1, 0], [2, 1, 1], [3, 0, 1], [3, 1, 1], [3, 2, 1], [4, 1, 1], [4, 2, 1]].map(function (c, i) {
      var o = { r: 0, w: 0, g: 0 };
      o[main] = c[0]; o[a] += c[1]; o[b] += c[2];
      var pts = [2, 3, 3, 4, 5, 5, 6][i];
      return { pts: pts, raven: pts === 4 || pts === 6, r: o.r, w: o.w, g: o.g };
    });
  }
  var WB_SPELLS = {
    copia: { n: "豐收咒", d: "取得 3 份任意材料" },
    magus: { n: "巫師咒", d: "購買最上方的銅鍋，可用任意材料支付相同數量" },
    strix: { n: "夜梟咒", d: "購買最上方的鐵鍋，可用任意材料支付相同數量" },
    sanatio: { n: "療癒咒", d: "購買最上方的銀鍋，可用任意材料支付相同數量" },
    optio: { n: "抉擇咒", d: "依卡面價格，購買任一鍋子" },
    herba: { n: "藥草咒", d: "支付 1 份藥草汁，取得 2 支試管" },
    lupus: { n: "狼血咒", d: "支付 1 份狼血，取得 2 支試管" },
    serpens: { n: "蛇毒咒", d: "支付 1 份蛇毒，取得 2 支試管" },
  };
  Room.modes.brew = {
    name: "魔女的佳釀", minPlayers: 3, needsSongs: false,
    start: function (room) {
      var ms = room.ms;
      if (room.players.length > 5) fail("魔女的佳釀最多 5 位玩家");
      ms.order = shuffle(room.players.map(function (p) { return p.id; }));
      ms.res = {}; ms.cards = {};
      ms.order.forEach(function (id) { ms.res[id] = { r: 1, w: 1, g: 1, gold: 2, vial: 0 }; ms.cards[id] = []; });
      ms.stacks = {
        copper: wbCauldrons("r", "w", "g"), iron: wbCauldrons("w", "g", "r"), silver: wbCauldrons("g", "r", "w"),
        gold: [4, 5, 6, 7, 8].map(function (n, i) { return { need: n, pts: i + 1, raven: i === 2 || i === 4 }; }),
        ing: [3, 4, 5, 6, 7].map(function (n, i) { return { need: n, pts: i + 1, raven: i === 2 || i === 4 }; }),
      };
      ms.pool = { gold: 0, ing: { r: 0, w: 0, g: 0 } };
      ms.spells = shuffle(Object.keys(WB_SPELLS));
      ms.blockDeck = []; ms.blocked = [];
      ms.set = 0; ms.leader = ms.order[0]; ms.last = null; ms.ask = null; ms.round = null;
      this.score(room);
      room.addLog("遊戲開始。每回合選擇 5 張角色牌，第 4 隻烏鴉出現後，該回合結束時計分");
      bannerOf(room, "魔女的佳釀", "每回合選擇 5 張角色牌");
      this.startSet(room);
    },
    say: function (room, text) { var ms = room.ms; ms.last = { text: text, seq: ((ms.last && ms.last.seq) || 0) + 1 }; room.addLog(text); },
    points: function (ms, id) { return ms.cards[id].reduce(function (t, c) { return t + c.pts; }, 0) + ms.res[id].vial; },
    ravens: function (ms) { var n = 0; ms.order.forEach(function (id) { ms.cards[id].forEach(function (c) { if (c.raven) n++; }); }); return n; },
    score: function (room) { var ms = room.ms, self = this; ms.order.forEach(function (id) { room.scores[id] = self.points(ms, id); }); },
    ings: function (R) { return R.r + R.w + R.g; },
    // 以下三個只給畫面用：記住這一輪開始時的數量，結束時算出每個人多了、少了什麼
    snap: function (ms) { var o = {}; ms.order.forEach(function (id) { var R = ms.res[id]; o[id] = { r: R.r, w: R.w, g: R.g, gold: R.gold, vial: R.vial, n: ms.cards[id].length }; }); return o; },
    gains: function (ms) {
      var R0 = ms.round, o = {};
      if (!R0 || !R0.snap) return o;
      ms.order.forEach(function (id) {
        var a = R0.snap[id], R = ms.res[id], d = { cards: a ? ms.cards[id].slice(a.n) : [], miss: (R0.miss || {})[id] || "" };
        ["r", "w", "g", "gold", "vial"].forEach(function (k) { d[k] = a ? R[k] - a[k] : 0; });
        o[id] = d;
      });
      return o;
    },
    nextLeader: function (ms) { var n = ms.order.length, i0 = ms.order.indexOf(ms.leader); for (var i = 0; i < n; i++) { var id = ms.order[(i0 + i) % n]; if (ms.hands[id].length) return id; } return null; },
    miss: function (room, pid, text, why) { var R0 = room.ms.round; this.say(room, text); if (R0) (R0.miss = R0.miss || {})[pid] = why; return false; },
    startSet: function (room) {
      var ms = room.ms, k = ms.order.length === 3 ? 2 : ms.order.length === 4 ? 1 : 0;
      ms.set++;
      room.qIdx = ms.set;
      if (ms.blockDeck.length < k) ms.blockDeck = shuffle(WB_KEYS.slice());
      ms.blocked = ms.blockDeck.splice(0, k);
      ms.hands = {}; ms.picked = {}; ms.five = {};
      ms.order.forEach(function (id) { ms.hands[id] = []; });
      ms.step = "pick"; ms.round = null; ms.ask = null;
      if (ms.blocked.length) this.say(room, "第 " + ms.set + " 回合停用角色：「" + ms.blocked.map(function (r) { return WB_ROLES[r].n; }).join("」「") + "」");
      room.setTimer(WB.pick * 1000, "p_pick");
    },
    beginRound: function (room, from) {
      var ms = room.ms, n = ms.order.length, i0 = ms.order.indexOf(from);
      for (var i = 0; i < n; i++) {
        var id = ms.order[(i0 + i) % n];
        if (ms.hands[id].length) {
          ms.round = { leader: id, role: null, holder: null, queue: [], qi: 0, table: [], protect: {}, snap: this.snap(ms), miss: {} };
          ms.step = "lead";
          return room.setTimer(WB.lead * 1000, "p_lead");
        }
      }
      this.endSet(room);
    },
    endSet: function (room) {
      var ms = room.ms, self = this;
      ms.spells.push(ms.spells.shift());
      this.score(room);
      var rv = this.ravens(ms);
      if (rv >= 4) {
        var key = function (id) { var R = ms.res[id]; return self.points(ms, id) * 1000 + self.ings(R) + R.gold; };
        var best = ms.order.slice().sort(function (a, b) { return key(b) - key(a); });
        var tops = best.filter(function (id) { return key(id) === key(best[0]); });
        finish(room, "桌上有 " + rv + " 張烏鴉牌，遊戲結束。" + tops.map(function (id) { return name(room, id); }).join("、") + " 以 " + self.points(ms, best[0]) + " 分獲勝");
        room.winnerId = best[0];
        ms.result = { winners: tops, rank: best };
        ms.step = "over";
        return;
      }
      this.say(room, "第 " + ms.set + " 回合結束，翻開下一張魔咒。烏鴉 " + rv + " / 4");
      this.startSet(room);
    },
    act: function (room, pid, a, d) {
      var ms = room.ms, self = this;
      if (a === "pick") {
        if (ms.step !== "pick") fail("目前不是選擇角色的階段");
        var roles = listOf(d.roles);
        if (roles.length !== 5 || roles.some(function (r, i) { return WB_KEYS.indexOf(r) < 0 || roles.indexOf(r) !== i || ms.blocked.indexOf(r) >= 0; })) fail("請選擇 5 張不同的角色，停用的角色不可選擇");
        ms.hands[pid] = roles.slice(); (ms.five = ms.five || {})[pid] = roles.slice(); ms.picked[pid] = true;
        if (ms.order.every(function (id) { return ms.picked[id]; })) { room.clearTimer(); this.say(room, "所有玩家已選擇角色，起始玩家：" + name(room, ms.leader)); return this.beginRound(room, ms.leader); }
        return;
      }
      if (a === "ans") return this.answer(room, pid, d);
      var R0 = ms.round;
      if (a === "lead") {
        if (ms.step !== "lead" || pid !== R0.leader) fail("尚未輪到你");
        var i = ms.hands[pid].indexOf(d.role);
        if (i < 0) fail("你手上沒有這張");
        ms.hands[pid].splice(i, 1);
        R0.role = d.role; R0.holder = pid; R0.table.push({ pid: pid, kind: "claim" });
        for (var k = 1; k < ms.order.length; k++) R0.queue.push(ms.order[(ms.order.indexOf(pid) + k) % ms.order.length]);
        this.say(room, name(room, pid) + "：「我是" + WB_ROLES[d.role].n + "！」");
        return this.nextFollower(room);
      }
      if (a === "follow") {
        if (ms.step !== "follow" || R0.queue[R0.qi] !== pid) fail("尚未輪到你");
        ms.hands[pid].splice(ms.hands[pid].indexOf(R0.role), 1);
        if (d.claim) {
          R0.holder = pid; R0.table.push({ pid: pid, kind: "claim" });
          this.say(room, name(room, pid) + "：「我才是" + WB_ROLES[R0.role].n + "！」");
          R0.qi++;
          return this.nextFollower(room);
        }
        R0.table.push({ pid: pid, kind: "favor" });
        this.say(room, name(room, pid) + "：「就這樣吧。」（" + WB_ROLES[R0.role].fav + "）");
        if (this.doRole(room, pid, R0.role, "fav", "follow")) return;
        R0.qi++;
        return this.nextFollower(room);
      }
      fail("無效的操作");
    },
    nextFollower: function (room) {
      var ms = room.ms, R0 = ms.round;
      while (R0.qi < R0.queue.length) {
        var p = R0.queue[R0.qi];
        if (ms.hands[p].indexOf(R0.role) >= 0) { ms.step = "follow"; return room.setTimer(WB.follow * 1000, "p_follow"); }
        R0.table.push({ pid: p, kind: "pass" });
        R0.qi++;
      }
      var H = R0.holder;
      this.say(room, name(room, H) + " 是" + WB_ROLES[R0.role].n + "：" + WB_ROLES[R0.role].full);
      if (this.doRole(room, H, R0.role, "full", "full")) return;
      this.afterFull(room);
    },
    afterFull: function (room) {
      var ms = room.ms;
      this.score(room);
      ms.leader = ms.round.holder;
      ms.step = "pause";
      room.setTimer(WB.pause * 1000, "p_pause");
    },
    ask: function (room, pid, kind, extra) {
      var ms = room.ms;
      ms.ask = Object.assign({ pid: pid, kind: kind }, extra);
      ms.step = "ask";
      room.setTimer(WB.ask * 1000, "p_ask");
      return true;
    },
    canPay: function (R, c, gold) { return R.r >= c.r && R.w >= c.w && R.g >= c.g && R.gold >= (gold || 0); },
    buy: function (room, pid, stack, gold, how) {
      var ms = room.ms, R = ms.res[pid], c = ms.stacks[stack][0];
      R.r -= c.r; R.w -= c.w; R.g -= c.g; R.gold -= gold || 0;
      ms.cards[pid].push({ t: stack, pts: c.pts, raven: c.raven });
      ms.stacks[stack].shift();
      this.say(room, name(room, pid) + " " + (how || "購買") + WB_STACKS[stack] + "（" + c.pts + " 分" + (c.raven ? "・烏鴉" : "") + "）");
    },
    // 回傳 true 表示要等玩家選擇
    doRole: function (room, pid, role, mode, then) {
      var ms = room.ms, R = ms.res[pid], full = mode === "full", self = this, info = WB_ROLES[role];
      var base = { then: then, role: role, mode: mode };
      if (role === "wolf" || role === "snake" || role === "herb") { R[{ wolf: "r", snake: "w", herb: "g" }[role]] += full ? 3 : 1; return false; }
      if (role === "alch") {
        var have = ["r", "w", "g"].filter(function (c) { return R[c] > 0; });
        if (!have.length) return this.miss(room, pid, name(room, pid) + " 沒有材料可支付", "沒有材料");
        if (have.length === 1) { R[have[0]]--; R.gold += full ? 5 : 2; return false; }
        return this.ask(room, pid, "pick1", Object.assign(base, { colors: have }));
      }
      if (role === "fort") { if (R.gold < 1) return this.miss(room, pid, name(room, pid) + " 沒有金塊", "沒有金塊"); R.gold--; R.vial += full ? 2 : 1; return false; }
      if (role === "assist") {
        if (R.gold < 1) return this.miss(room, pid, name(room, pid) + " 沒有金塊", "沒有金塊");
        return this.ask(room, pid, "gain", Object.assign(base, { n: full ? 3 : 1, src: "assist" }));
      }
      if (info.stack) {
        var top = ms.stacks[info.stack][0];
        if (!top) return this.miss(room, pid, WB_STACKS[info.stack] + "已售完", WB_STACKS[info.stack] + "已售完");
        if (!this.canPay(R, top, full ? 0 : 2)) return this.miss(room, pid, name(room, pid) + " 的資源不足，無法購買" + WB_STACKS[info.stack], "資源不足");
        this.buy(room, pid, info.stack, full ? 0 : 2);
        if (this.ings(R)) return this.ask(room, pid, "vial", base);
        return false;
      }
      if (role === "cutpurse" || role === "monk") {
        if (!full) { ms.round.protect[pid] = true; return false; }
        return this.steal(room, pid, role === "cutpurse" ? "gold" : "ing", base);
      }
      if (role === "warlock") {
        if (!full) { R.gold++; return false; }
        var sp = ms.spells[0];
        this.say(room, name(room, pid) + " 施放" + WB_SPELLS[sp].n + "（" + WB_SPELLS[sp].d + "）");
        if (sp === "copia") return this.ask(room, pid, "gain", Object.assign(base, { n: 3, src: "copia" }));
        if (sp === "herba" || sp === "lupus" || sp === "serpens") {
          var col = { herba: "g", lupus: "r", serpens: "w" }[sp];
          if (R[col] < 1) return this.miss(room, pid, name(room, pid) + " 沒有" + WB_ING[col], "沒有" + WB_ING[col]);
          R[col]--; R.vial += 2; return false;
        }
        if (sp === "optio") {
          var ok = ["copper", "iron", "silver"].filter(function (s) { return ms.stacks[s][0] && self.canPay(R, ms.stacks[s][0], 0); });
          if (!ok.length) return this.miss(room, pid, name(room, pid) + " 的資源不足，無法購買鍋子", "資源不足");
          return this.ask(room, pid, "stack", Object.assign(base, { stacks: ok }));
        }
        var st = { magus: "copper", strix: "iron", sanatio: "silver" }[sp], tp = ms.stacks[st][0];
        if (!tp) return this.miss(room, pid, WB_STACKS[st] + "已售完", WB_STACKS[st] + "已售完");
        var need = tp.r + tp.w + tp.g;
        if (this.ings(R) < need) return this.miss(room, pid, name(room, pid) + " 的材料不足 " + need + " 份", "材料不足");
        return this.ask(room, pid, "pay", Object.assign(base, { n: need, stack: st }));
      }
      return false;
    },
    steal: function (room, pid, kind, base) {
      var ms = room.ms, R = ms.res[pid], self = this, protect = ms.round.protect, got = 0;
      ms.order.forEach(function (o) {
        if (o === pid) return;
        var V = ms.res[o];
        if (kind === "gold") {
          var lg = Math.max(0, Math.floor(V.gold / 3) - (protect[o] ? 1 : 0));
          V.gold -= lg; ms.pool.gold += lg; got += lg;
        } else {
          var li = Math.max(0, Math.floor(self.ings(V) / 4) - (protect[o] ? 1 : 0));
          for (var i = 0; i < li; i++) { var c = ["r", "w", "g"].sort(function (a, b) { return V[b] - V[a]; })[0]; V[c]--; ms.pool.ing[c]++; got++; }
        }
      });
      var top = ms.stacks[kind][0], have = kind === "gold" ? ms.pool.gold : this.ings(ms.pool.ing);
      this.say(room, name(room, pid) + (kind === "gold" ? " 收取 " + got + " 個金塊，" : " 收取 " + got + " 份材料，") + WB_STACKS[kind] + "累積 " + have + (top ? " / " + top.need : ""));
      if (!top) return false;
      if (have >= top.need) { this.takeShelf(room, pid, kind); return false; }
      var deficit = top.need - have;
      if (kind === "gold" && R.gold >= deficit) return this.ask(room, pid, "addGold", Object.assign(base, { n: deficit }));
      if (kind === "ing" && this.ings(R) >= deficit) return this.ask(room, pid, "addIng", Object.assign(base, { n: deficit }));
      return false;
    },
    takeShelf: function (room, pid, kind) {
      var ms = room.ms, top = ms.stacks[kind].shift();
      ms.cards[pid].push({ t: kind, pts: top.pts, raven: top.raven });
      if (kind === "gold") ms.pool.gold = 0; else ms.pool.ing = { r: 0, w: 0, g: 0 };
      this.say(room, name(room, pid) + " 取得" + WB_STACKS[kind] + "（" + top.pts + " 分" + (top.raven ? "・烏鴉" : "") + "）");
    },
    countColors: function (list) { var o = { r: 0, w: 0, g: 0 }; (list || []).forEach(function (c) { if (o[c] !== undefined) o[c]++; }); return o; },
    answer: function (room, pid, d) {
      var ms = room.ms, A = ms.ask, R = ms.res[pid], self = this;
      if (ms.step !== "ask" || !A || A.pid !== pid) fail("目前不需要你選擇");
      var list = listOf(d.colors).filter(function (c) { return c === "r" || c === "w" || c === "g"; });
      var cnt = this.countColors(list);
      if (A.kind === "pick1") {
        if (A.colors.indexOf(d.color) < 0) fail("請選擇一種你持有的材料");
        R[d.color]--; R.gold += A.mode === "full" ? 5 : 2;
        this.say(room, name(room, pid) + " 支付 1 份" + WB_ING[d.color] + "，取得 " + (A.mode === "full" ? 5 : 2) + " 個金塊");
      } else if (A.kind === "gain") {
        if (list.length !== A.n) fail("請選擇 " + A.n + " 份材料");
        if (A.src === "assist") R.gold--;
        R.r += cnt.r; R.w += cnt.w; R.g += cnt.g;
        this.say(room, name(room, pid) + " 取得 " + list.map(function (c) { return WB_ING[c]; }).join("、"));
      } else if (A.kind === "vial") {
        if (d.color) {
          if (!R[d.color]) fail("你沒有這種材料");
          R[d.color]--; R.vial++;
          this.say(room, name(room, pid) + " 支付 1 份" + WB_ING[d.color] + "，取得 1 支試管");
        }
      } else if (A.kind === "pay") {
        if (list.length !== A.n || cnt.r > R.r || cnt.w > R.w || cnt.g > R.g) fail("請選擇 " + A.n + " 份你有的材料");
        var top = ms.stacks[A.stack][0];
        R.r -= cnt.r; R.w -= cnt.w; R.g -= cnt.g;
        ms.cards[pid].push({ t: A.stack, pts: top.pts, raven: top.raven });
        ms.stacks[A.stack].shift();
        this.say(room, name(room, pid) + " 以魔咒購買" + WB_STACKS[A.stack] + "（" + top.pts + " 分" + (top.raven ? "・烏鴉" : "") + "）");
      } else if (A.kind === "stack") {
        if (A.stacks.indexOf(d.stack) < 0) fail("請選擇一個可購買的鍋子");
        this.buy(room, pid, d.stack, 0, "以魔咒購買");
      } else if (A.kind === "addGold") {
        if (d.yes) { R.gold -= A.n; ms.pool.gold += A.n; this.takeShelf(room, pid, "gold"); }
      } else if (A.kind === "addIng") {
        if (list.length) {
          if (list.length !== A.n || cnt.r > R.r || cnt.w > R.w || cnt.g > R.g) fail("請選擇 " + A.n + " 份你有的材料");
          R.r -= cnt.r; R.w -= cnt.w; R.g -= cnt.g;
          this.takeShelf(room, pid, "ing");
        }
      }
      ms.ask = null;
      return this.resume(room, A.then);
    },
    resume: function (room, then) {
      var ms = room.ms;
      this.score(room);
      if (then === "follow") { ms.round.qi++; return this.nextFollower(room); }
      return this.afterFull(room);
    },
    autoAnswer: function (room) {
      var ms = room.ms, A = ms.ask, R = ms.res[A.pid];
      var most = function () { return ["r", "w", "g"].sort(function (a, b) { return R[b] - R[a]; })[0]; };
      if (A.kind === "pick1") return this.answer(room, A.pid, { color: A.colors.sort(function (a, b) { return R[b] - R[a]; })[0] });
      if (A.kind === "gain") { var g = []; for (var i = 0; i < A.n; i++) g.push(["r", "w", "g"][i % 3]); return this.answer(room, A.pid, { colors: g }); }
      if (A.kind === "pay") {
        var tmp = { r: R.r, w: R.w, g: R.g }, out = [];
        for (var j = 0; j < A.n; j++) { var c = ["r", "w", "g"].sort(function (a, b) { return tmp[b] - tmp[a]; })[0]; tmp[c]--; out.push(c); }
        return this.answer(room, A.pid, { colors: out });
      }
      if (A.kind === "stack") { var ms2 = ms; return this.answer(room, A.pid, { stack: A.stacks.slice().sort(function (a, b) { return ms2.stacks[b][0].pts - ms2.stacks[a][0].pts; })[0] }); }
      return this.answer(room, A.pid, {});
    },
    timer: function (room, kind) {
      var ms = room.ms, self = this;
      if (kind === "p_pick" && ms.step === "pick") {
        ms.order.forEach(function (id) {
          if (ms.picked[id]) return;
          ms.hands[id] = shuffle(WB_KEYS.filter(function (r) { return ms.blocked.indexOf(r) < 0; })).slice(0, 5); (ms.five = ms.five || {})[id] = ms.hands[id].slice(); ms.picked[id] = true;
        });
        this.say(room, "時間到，系統已為未完成的玩家選滿 5 張");
        return this.beginRound(room, ms.leader);
      }
      if (kind === "p_lead" && ms.step === "lead") return this.act(room, ms.round.leader, "lead", { role: pick(ms.hands[ms.round.leader]) });
      if (kind === "p_follow" && ms.step === "follow") return this.act(room, ms.round.queue[ms.round.qi], "follow", { claim: false });
      if (kind === "p_ask" && ms.step === "ask") return this.autoAnswer(room);
      if (kind === "p_pause" && ms.step === "pause") return this.beginRound(room, ms.leader);
    },
    view: function (room, pid) {
      var ms = room.ms, self = this, R0 = ms.round, A = ms.ask, players = {};
      ms.order.forEach(function (id) {
        players[id] = { res: ms.res[id], cards: ms.cards[id], pts: self.points(ms, id), hand: ms.hands[id] ? ms.hands[id].length : 0, picked: !!(ms.picked && ms.picked[id]) };
      });
      var tops = {};
      Object.keys(ms.stacks).forEach(function (k) { tops[k] = { top: ms.stacks[k][0] || null, left: ms.stacks[k].length }; });
      return {
        kind: "brew", step: ms.step, order: ms.order, set: ms.set, roles: WB_ROLES, keys: WB_KEYS, ing: WB_ING, stackNames: WB_STACKS,
        blocked: ms.blocked, hand: ms.hands && ms.hands[pid] ? ms.hands[pid] : [], five: (ms.five && ms.five[pid]) || null, picked: !!(ms.picked && ms.picked[pid]), players: players,
        tops: tops, pool: ms.pool, spell: { key: ms.spells[0], n: WB_SPELLS[ms.spells[0]].n, d: WB_SPELLS[ms.spells[0]].d }, ravens: this.ravens(ms),
        round: R0 ? { leader: R0.leader, role: R0.role, holder: R0.holder, table: R0.table, current: ms.step === "follow" ? R0.queue[R0.qi] : null } : null,
        mustFollow: ms.step === "follow" && R0 && R0.queue[R0.qi] === pid,
        // 只給畫面用：一輪結束時每個人的增減、下一位帶頭的人，還有結束時的名次
        gains: ms.step === "pause" || ms.step === "over" ? this.gains(ms) : null, next: ms.step === "pause" ? this.nextLeader(ms) : null, result: ms.result || null,
        ask: A ? { pid: A.pid, kind: A.kind, mode: A.mode } : null,
        myAsk: A && A.pid === pid ? { kind: A.kind, n: A.n || 0, colors: A.colors || null, stacks: A.stacks || null, stack: A.stack || null, role: A.role, mode: A.mode } : null,
        last: ms.last, progress: "第 " + ms.set + " 組・烏鴉 " + this.ravens(ms) + "/4",
      };
    },
  };

  if (typeof module !== "undefined") module.exports = { UC_WORDS: UC_WORDS, JO_WORDS: JO_WORDS, KW_WORDS: KW_WORDS, DRAW_EXTRA: DRAW_EXTRA, CARD_TOPICS: CARD_TOPICS };
})(typeof Room !== "undefined" ? { Room: Room, shuffle: shuffle, pick: pick, fail: fail, norm: norm, lyricNorm: lyricNorm, lcsLen: lcsLen, lyricTokens: lyricTokens, titleMask: titleMask } : require("./engine.js"));
