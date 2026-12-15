// 關鍵字接唱的歌詞索引：建索引的共用程式（曲庫管理頁和 tools/build_kw_index.js 都用這一份）
//
// 到 LRCLIB（公開的歌詞資料庫）查歌詞，找出含有每個關鍵字的那幾句（連同前後各一句），
// 把裡面「相鄰兩個字」做成 16 位元雜湊存起來。只存雜湊，看不出原本的歌詞；歌詞本身不會存。
// 關鍵字或比對方式改了就把 VERSION 加一，舊的索引會整份重建。
(function (root) {
  var E = typeof module !== "undefined" && typeof require === "function" && typeof lyricTokens === "undefined" ? require("./engine.js") : { lyricTokens: lyricTokens, kwBigrams: kwBigrams };
  var VERSION = 1;
  var WORDS = ("愛 雨 夢 月亮 星星 天空 眼淚 想念 永遠 寂寞 回憶 風 海 花 春天 夏天 秋天 冬天 黑夜 太陽 " +
    "微笑 擁抱 心 青春 朋友 離開 等待 自由 飛 路 家 媽媽 城市 時間 明天 昨天 快樂 傷心 溫柔 勇敢 相信 未來 " +
    "世界 一個人 我們 天使 秘密 雪 彩虹 晴天 煙火 玫瑰 蝴蝶 電話 名字 故事 情歌 遺憾 思念 宇宙 流星 雲 山 " +
    "酒 孤單 溫暖 夢想 翅膀 天堂 地球 月光 黃昏 生日 承諾 幸福 浪漫 心跳 眼睛 背影 季節 光 火 船 窗 " +
    "影子 燈 街 雨天 再見 謝謝 對不起 珍惜 後悔 放手 習慣 陪伴 守護 記得 忘記 一輩子 從前 現在 遠方 回家").split(" ").filter(Boolean);

  function loose(s) { return String(s || "").toLowerCase().replace(/[\s\-_.,，。！!？?、'’"()（）\[\]【】《》〈〉~～♪℃…:：]/g, ""); }
  function lrcLines(rec) {
    var txt = rec.plainLyrics || (rec.syncedLyrics || "").replace(/\[[^\]]*\]/g, "");
    return txt.split(/\n/).map(function (l) { return l.trim(); }).filter(function (l) {
      return l && !/^(作詞|作曲|編曲|製作|監製|词|曲|编曲|制作|lyrics|composer|written)\s*[:：]/i.test(l);
    });
  }
  // 要建索引的歌：內建歌單裡的華語、台語、粵語歌（不含配樂）
  function pickSongs(bank) {
    return (bank || []).filter(function (s) { return ["zh", "tw", "yue"].indexOf(s.c || "zh") >= 0 && s.k && !/(^|,)score(,|$)/.test(s.g || ""); });
  }
  // 和遊戲裡查歌詞的方式一樣：歌名（含別名）＋第一位歌手，再用歌名＋歌手整串搜尋
  // o = { base, s2t, t2s, getJSON(url) → Promise(陣列) }；找到回傳歌詞每一行（已轉繁體），找不到回傳 null
  function lyricsOf(song, o) {
    var s2t = o.s2t || function (x) { return x; }, t2s = o.t2s || function (x) { return x; };
    var titles = [song.t].concat(song.x || []), artist = String(song.a || "").split(/[、&,]/)[0];
    var want = titles.map(function (t) { return loose(s2t(t)); }), who = loose(s2t(artist));
    var urls = [];
    titles.forEach(function (t) {
      urls.push(o.base + "/api/search?track_name=" + encodeURIComponent(t) + "&artist_name=" + encodeURIComponent(artist));
      if (t2s(t) !== t || t2s(artist) !== artist) urls.push(o.base + "/api/search?track_name=" + encodeURIComponent(t2s(t)) + "&artist_name=" + encodeURIComponent(t2s(artist)));
    });
    urls.push(o.base + "/api/search?q=" + encodeURIComponent(titles[0] + " " + artist));
    var i = 0;
    function next() {
      if (i >= urls.length) return Promise.resolve(null);
      return o.getJSON(urls[i++]).then(function (list) {
        var rec = (Array.isArray(list) ? list : []).filter(function (r) {
          if (r.instrumental || !(r.plainLyrics || r.syncedLyrics)) return false;
          var tn = loose(s2t(r.trackName)), an = loose(s2t(r.artistName));
          return want.some(function (w) { return w && (tn.indexOf(w) >= 0 || w.indexOf(tn) >= 0); }) && (!who || an.indexOf(who) >= 0 || who.indexOf(an) >= 0);
        })[0];
        return rec ? lrcLines(rec).map(function (l) { return s2t(l); }) : next();
      });
    }
    return next();
  }
  function b64(u16) {
    var u8 = new Uint8Array(u16.buffer, u16.byteOffset, u16.byteLength);
    if (typeof Buffer !== "undefined" && typeof btoa === "undefined") return Buffer.from(u8).toString("base64");
    var s = "";
    for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
    return btoa(s);
  }
  function has(tokens, W) {
    for (var i = 0; i + W.length <= tokens.length; i++) {
      var ok = true;
      for (var k = 0; k < W.length; k++) if (tokens[i + k] !== W[k]) { ok = false; break; }
      if (ok) return true;
    }
    return false;
  }
  var WT = null;
  function wordTokens() { return WT || (WT = WORDS.map(function (w) { return E.lyricTokens(w); })); }
  // 一首歌的歌詞 → 這首歌在各關鍵字底下的雜湊：[[關鍵字編號, base64], ...]
  function songEntry(lines) {
    var toks = lines.map(function (l) { return E.lyricTokens(l); }), out = [];
    wordTokens().forEach(function (T, n) {
      if (!T.length) return;
      var set = {};
      toks.forEach(function (t, li) {
        if (!has(t, T)) return;
        var win = (toks[li - 1] || []).concat(t, toks[li + 1] || []);
        E.kwBigrams(win).forEach(function (h) { set[h] = 1; });
      });
      var hs = Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
      if (hs.length) out.push([n, b64(Uint16Array.from(hs))]);
    });
    return out;
  }
  // 一首一首的結果 → 依關鍵字分好的索引檔
  // entries = { 歌的編號: [[關鍵字編號, base64], ...] }
  function assemble(entries, info) {
    var lists = WORDS.map(function () { return []; });
    Object.keys(entries).sort().forEach(function (k) { (entries[k] || []).forEach(function (e) { if (lists[e[0]]) lists[e[0]].push([k, e[1]]); }); });
    var meta = { v: VERSION, built: (info && info.built) || new Date().toISOString(), songs: (info && info.songs) || 0, found: (info && info.found) || 0, files: {} }, files = {};
    lists.forEach(function (L, n) {
      if (!L.length) return;
      var f = "w" + n;
      meta.files[WORDS[n]] = { f: f, n: L.length };
      files[f] = { w: WORDS[n], s: L };
    });
    return { meta: meta, files: files };
  }
  // 存進資料庫的一首歌：沒歌詞是 ""，有的話是「編號:雜湊,編號:雜湊」
  function packEntry(e) { return e ? e.map(function (x) { return x[0] + ":" + x[1]; }).join(",") : ""; }
  function unpackEntry(s) { return s ? String(s).split(",").map(function (p) { var i = p.indexOf(":"); return [Number(p.slice(0, i)), p.slice(i + 1)]; }) : null; }

  var api = { VERSION: VERSION, WORDS: WORDS, loose: loose, lrcLines: lrcLines, pickSongs: pickSongs, lyricsOf: lyricsOf, songEntry: songEntry, assemble: assemble, packEntry: packEntry, unpackEntry: unpackEntry };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.MKKwBuild = api;
})(typeof window !== "undefined" ? window : null);
