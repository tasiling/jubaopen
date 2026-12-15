// 音樂殺：瀏覽器端錄音分析（音高曲線＋語音轉文字）
var MKAudio = (function () {
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var AC = window.AudioContext || window.webkitAudioContext;

  // YIN 音高偵測：回傳頻率（Hz），偵測不到回傳 0
  function yin(buf, sr) {
    var thr = 0.15;
    var tauMin = Math.floor(sr / 1000), tauMax = Math.min(Math.floor(sr / 70), Math.floor(buf.length / 2) - 1);
    var W = buf.length - tauMax;
    var d = new Float32Array(tauMax + 1);
    for (var tau = 1; tau <= tauMax; tau++) {
      var s = 0;
      for (var i = 0; i < W; i++) { var df = buf[i] - buf[i + tau]; s += df * df; }
      d[tau] = s;
    }
    var run = 0, best = -1;
    d[0] = 1;
    var c = new Float32Array(tauMax + 1);
    c[0] = 1;
    for (tau = 1; tau <= tauMax; tau++) { run += d[tau]; c[tau] = run ? (d[tau] * tau) / run : 1; }
    for (tau = tauMin; tau <= tauMax; tau++) {
      if (c[tau] < thr) {
        while (tau + 1 <= tauMax && c[tau + 1] < c[tau]) tau++;
        best = tau;
        break;
      }
    }
    if (best < 0) return 0;
    var x0 = best > 1 ? best - 1 : best, x2 = best + 1 <= tauMax ? best + 1 : best;
    var b = best;
    if (x0 !== best && x2 !== best) {
      var s0 = c[x0], s1 = c[best], s2 = c[x2];
      var den = 2 * (2 * s1 - s2 - s0);
      if (den) b = best + (s2 - s0) / den;
    }
    return sr / b;
  }

  function supported() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && AC); }
  function sttSupported() { return !!SR; }

  // 開始錄音分析。opts: { onLevel(rms, semitone), onText(text), onError(msg), stt: true }
  function start(opts) {
    opts = opts || {};
    var ctx = null, stream = null, timer = null, contour = [], rec = null;
    var finalText = "", interim = "", sttOn = !!SR && opts.stt !== false, sttErr = false, sttWhy = SR ? "" : "none", recEnded = true, stopped = false;
    var t0 = Date.now(), sttMsg = "", sttAt = 0, heard = false, restarts = 0;

    var ready = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: true } }).then(function (s) {
      stream = s;
      if (stopped) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      ctx = new AC();
      if (ctx.resume) ctx.resume();
      var src = ctx.createMediaStreamSource(s);
      var an = ctx.createAnalyser();
      an.fftSize = 2048;
      src.connect(an);
      var buf = new Float32Array(an.fftSize);
      timer = setInterval(function () {
        an.getFloatTimeDomainData(buf);
        var rms = 0;
        for (var i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
        rms = Math.sqrt(rms / buf.length);
        var f = rms > 0.01 ? yin(buf, ctx.sampleRate) : 0;
        var st = f > 60 && f < 1100 ? Math.round((12 * Math.log(f / 440) / Math.LN2 + 69) * 10) / 10 : null;
        if (contour.length < 1800) contour.push(st);
        if (opts.onLevel) opts.onLevel(rms, st);
      }, 50);
    }).catch(function (e) {
      if (opts.onError) opts.onError("沒辦法使用麥克風，請確認瀏覽器已允許麥克風權限");
      throw e;
    });

    if (sttOn) {
      try {
        rec = new SR();
        rec.lang = opts.lang || "zh-TW";
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = function (e) {
          interim = "";
          for (var i = e.resultIndex; i < e.results.length; i++) {
            var r = e.results[i];
            if (r.isFinal) finalText += r[0].transcript; else interim += r[0].transcript;
          }
          if ((finalText + interim).trim()) heard = true;
          if (opts.onText) opts.onText(finalText + interim);
        };
        rec.onerror = function (e) {
          if (e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "network" || e.error === "audio-capture" || e.error === "language-not-supported") {
            if (!sttErr) { sttWhy = e.error; sttMsg = e.message || ""; sttAt = (Date.now() - t0) / 1000; }
            sttErr = true;
          }
        };
        rec.onend = function () {
          recEnded = true;
          if (!stopped && !sttErr) { try { rec.start(); recEnded = false; restarts++; } catch (x) {} }
        };
        rec.start();
        recEnded = false;
      } catch (x) { sttOn = false; sttWhy = "start-failed"; }
    }

    function stop() {
      stopped = true;
      return ready.catch(function () {}).then(function () {
        clearInterval(timer);
        if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
        if (ctx && ctx.close) { try { ctx.close(); } catch (x) {} }
        return new Promise(function (resolve) {
          var done = false;
          function finish() {
            if (done) return;
            done = true;
            // 已經聽到字的話，之後重新開始辨識時出錯也不算不能用
            var ok = sttOn && (!sttErr || heard);
            resolve({ contour: contour, transcript: ok ? finalText + interim : null, stt: ok, sttWhy: ok ? "" : sttWhy || "unknown",
              sttMsg: sttMsg, sttAt: sttAt, sttRestarts: restarts });
          }
          if (rec && !recEnded) {
            rec.onend = function () { recEnded = true; finish(); };
            try { rec.stop(); } catch (x) { finish(); }
            setTimeout(finish, 1500);
          } else finish();
        });
      });
    }
    return { ready: ready, stop: stop };
  }

  // 只測語音辨識（不同時錄旋律）：用來找出是哪一步不能用
  function sttOnly(lang, ms, onText) {
    return new Promise(function (resolve) {
      if (!SR) return resolve({ ok: false, why: "none", msg: "", events: [] });
      var rec, text = "", events = [], t0 = Date.now(), err = null, done = false;
      function finish() {
        if (done) return;
        done = true;
        try { rec.abort(); } catch (x) {}
        resolve({ ok: !!text.trim() || (!err && events.indexOf("audiostart") >= 0), text: text, why: err ? err.error : "", msg: err ? err.message || "" : "", at: err ? err.at : 0, events: events, lang: lang });
      }
      try {
        rec = new SR();
        if (lang) rec.lang = lang;
        rec.continuous = false;
        rec.interimResults = true;
        ["start", "audiostart", "soundstart", "speechstart", "speechend", "audioend"].forEach(function (k) { rec["on" + k] = function () { events.push(k); }; });
        rec.onresult = function (e) {
          var t = "";
          for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
          text = t; if (onText) onText(t);
        };
        rec.onerror = function (e) { if (!err) err = { error: e.error, message: e.message, at: (Date.now() - t0) / 1000 }; events.push("error:" + e.error); };
        rec.onend = function () { events.push("end"); finish(); };
        rec.start();
      } catch (x) { err = { error: "start-failed", message: String(x && x.message || x), at: 0 }; return finish(); }
      setTimeout(function () { try { rec.stop(); } catch (x) {} setTimeout(finish, 1500); }, ms || 5000);
    });
  }

  return { supported: supported, sttSupported: sttSupported, start: start, sttOnly: sttOnly, yin: yin };
})();
