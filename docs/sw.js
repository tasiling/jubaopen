// 娛樂聚寶盆：把畫面存在這台裝置上，網路不好的地方也打得開（service worker，只有伺服器版會啟用，見 app.js）
// 一、圖片、字體、遊戲畫面程式：網址都帶內容雜湊（?v=八碼），內容變了網址就會變。存過的直接從裝置拿，不用再連線問有沒有更新
// 二、網頁本身（首頁和 config.js）：先連線拿最新的；等了三秒半還沒回應或連不上，才用上次存的那一份（新的那份在背景繼續拿，拿到就存起來）
// 三、連線、開房間、歌曲資料、版本檢查、曲庫管理頁、玩家上傳的頭像、專屬歌單的音檔：不經過這裡，照原本的方式走
// 「網路不好怎麼辦」（src/flow.js 的 stash）也是把檔案存進同一個地方。改了存放的名稱要兩邊一起改
"use strict";
var ART = "jb-art-1", PAGE = "jb-page-1", WAIT = 3500;
var ROOT = self.registration.scope; // 網站的根網址，結尾有斜線
var SKIP = /^(ws$|api\/|db\/|hall\/av\/u\/|own\/|kwidx\/|admin\.html|version\.txt|moved\.txt|sw\.js)/;
var HASHED = /[?&]v=[0-9a-f]{8}(&|$)/;
function nothing() {}
// 存檔在背景做完，不讓畫面等；這一步出任何狀況都不能影響把檔案交給畫面
function later(e, p) { p = p.catch(nothing); try { e.waitUntil(p); } catch (x) {} }

self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (all) {
    return Promise.all(all.filter(function (k) { return /^jb-/.test(k) && k !== ART && k !== PAGE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET" || r.headers.has("range") || r.url.indexOf(ROOT) !== 0) return;
  var u = new URL(r.url), p = u.pathname.slice(new URL(ROOT).pathname.length);
  if (SKIP.test(p) || /[?&]fresh=/.test(u.search)) return; // fresh：換新版本前，網頁自己去拿最新的首頁來存（src/flow.js 的 freshPage）
  if (HASHED.test(u.search)) return e.respondWith(art(e, r, u));
  if (p === "" || p === "index.html" || p === "config.js") return e.respondWith(page(e, r, ROOT + (p === "config.js" ? p : "")));
});

// 帶雜湊的檔案：有存就用；沒有才連線，拿到後存起來，同一個檔案的舊版本順手刪掉
function art(e, r, u) {
  return caches.open(ART).then(function (c) {
    return c.match(r.url).then(function (hit) {
      if (hit) return hit;
      return fetch(r).then(function (res) {
        if (res.status === 200 && res.type === "basic") {
          var copy = res.clone();
          later(e, c.put(r.url, copy).then(function () { return c.keys(u.origin + u.pathname, { ignoreSearch: true }); }).then(function (ks) {
            return Promise.all(ks.filter(function (k) { return k.url !== r.url; }).map(function (k) { return c.delete(k); }));
          })); // 裝置空間滿了就不存，照樣把檔案交給畫面
        }
        return res;
      });
    });
  }, function () { return fetch(r); });
}

// 網頁本身：連線優先，太慢或連不上才用存的
function page(e, r, key) {
  var net = fetch(r).then(function (res) {
    if (res.status === 200 && res.type === "basic" && !res.redirected) {
      var copy = res.clone();
      later(e, caches.open(PAGE).then(function (c) { return c.put(key, copy); }));
    }
    return res;
  });
  later(e, net);
  return caches.open(PAGE).then(function (c) { return c.match(key); }).catch(nothing).then(function (old) {
    if (!old) return net;
    return new Promise(function (ok) {
      var t = setTimeout(function () { ok(old); }, WAIT);
      net.then(function (res) { clearTimeout(t); ok(res.ok ? res : old); }, function () { clearTimeout(t); ok(old); });
    });
  });
}
