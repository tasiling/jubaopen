// 風聲：圖片和圖示。圖檔由 tools/fs_art.py 從美術原圖整理出來（src/fs/img/），圖示的向量在 icons.js
(function () {
  var D = "fs/img/", Q = "?v=@@FS_V@@", IC = window.MK_FS_ICONS || {};
  var LOGO = "M27 6 21 42C18 57 14 77 1 90C4 92 10 96 12 98C25 83 31 59 34 42L39 19H85C77 62 71 98 87 98C93 98 97 92 101 80C99 77 96 72 95 68C93 76 92 82 91 82C87 82 94 46 102 6ZM46 50H50L48 58H44ZM62 50H66L64 58H61ZM40 22 38 34H52L52 39H37L32 69H46L45 77L26 78L25 91L63 88C64 90 64 92 64 94L76 90C76 84 75 76 73 69H74L79 39H64L65 34H80L82 22ZM61 71 62 76 57 76 59 69H69ZM139 2 138 6H122L121 13H137L136 15H123L122 22H161L162 15H149L150 13H165L167 6H151L152 2ZM108 81 107 91H169L167 98H182L183 91H196L198 81H185L189 58H200L201 48H199C201 45 204 41 206 39C202 39 198 38 194 38C198 34 202 30 205 25L200 23H203C205 23 207 23 209 22C209 20 209 17 210 14C208 14 205 15 204 15C203 15 202 15 202 15C200 15 200 14 201 12L202 4H173L172 9C172 13 170 16 162 18C163 19 164 21 166 23L164 30H172L166 32C168 34 169 36 171 38C167 38 163 39 159 39C160 41 161 45 162 48H124C126 46 128 44 129 41H158L161 24H122L121 31C120 35 119 40 113 45C114 45 116 46 118 48H117L115 58H126L122 81ZM132 31H135L135 35H131L132 31ZM145 31H149L148 35H145ZM188 30C186 31 184 33 182 34C180 33 179 31 178 30ZM175 23C179 20 181 17 182 14H189C188 18 189 22 193 23ZM181 44C184 46 188 47 192 48H169C173 47 177 46 181 44ZM140 58H175L174 60H140ZM138 68H173L172 70H138ZM137 79H171L170 81H136Z";
  // 小尺寸也看得清楚的簡化圖示：密電、直達、文本、手牌、音量、選單（照介面設計圖畫的），其餘用美術給的圖示
  var SM = {mi:'<path d="M74 104V76a46 46 0 0 1 92 0v28h16v84l-14 14H72l-14-14v-84zm22 0h48V76a24 24 0 0 0-48 0zM120 130a13 13 0 0 0-7 24v22h14v-22a13 13 0 0 0-7-24z" fill-rule="evenodd"/><path d="M34 112h12v66H34zM12 130h12v30H12zM194 112h12v66h-12zM216 130h12v30h-12z"/>',
zhi:'<path d="M8 110h92V82l46 38-46 38v-28H8z"/><path d="M80 34h104l22 22v128l-22 22H80l-18-18v-34h22v26l6 4h86l10-10V66l-10-10H90l-6 4v22H62V50z"/><path d="M104 10h16v28h-16zM148 10h16v28h-16zM104 202h16v28h-16zM148 202h16v28h-16zM202 84h28v16h-28zM202 140h28v16h-28z"/>',
wen:'<path d="M30 26h180v118l-38 30H68l-38-30zm22 22v86l24 18h88l24-18V48z" fill-rule="evenodd"/><path d="M76 70h88v16H76zM76 104h60v16H76zM62 194h116l-18 20H80z"/>',
cards:'<path d="M88 22h122v172H88zm20 20v132h82V42z" fill-rule="evenodd"/><path d="M66 46l-40 12 36 160 60-14-8-18-38 8L52 72l14-4z"/>',
vol:'<path d="M18 86h46l58-46v160l-58-46H18z"/><path d="M150 78q34 42 0 84l14 12q44-54 0-108zM182 46q62 74 0 148l15 12q72-86 0-172z"/>',
menu:'<path d="M24 56h192v20H24zM24 110h192v20H24zM24 164h192v20H24z"/>',
'f-aid':'<path d="M12 104C12 46 60 10 120 10s108 36 108 94q-27-22-54 0-27-22-54 0-27-22-54 0-27-22-54 0z"/><path d="M24 112l66 42 8-10-56-40zM216 112l-66 42-8-10 56-40z"/><path d="M78 150h84v28H78zM78 186h34v44H78zM128 186h34v44h-34z"/>',
'f-swap':'<path d="M44 92h22V74l10-10h44l10 10v18h22v84H44zm36 0h36V78H80z" fill-rule="evenodd"/><path d="M162 92h34v84h-34zM178 78h14v8h-14z" opacity=".55"/><path d="M62 46Q120 2 178 38l12-18 12 50-50-4 14-14Q118 26 76 58zM178 198q-58 40-116 6l-12 18-12-50 50 4-14 14q46 24 90-4z"/>',
'f-file':'<path d="M60 22l96-12 6 40H54zM96 34l104-8 4 24h-96z" opacity=".6"/><path d="M14 58h84l16 20h112v36h-78a30 30 0 0 0-56 0H14zM14 130h76a30 30 0 0 0 20 22v76H14zM226 130h-76a30 30 0 0 1-20 22v76h96z" /><circle cx="120" cy="126" r="18"/>'};
  // 圖示放成一份共用的圖庫，畫面上只引用名字，重畫時比較輕
  var lib = document.createElement("div"); lib.hidden = true; lib.style.display = "none";
  lib.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg">' + Object.keys(Object.assign({}, IC, SM)).map(function (k) { return '<symbol id="fzi-' + k + '" viewBox="0 0 240 240">' + (SM[k] || '<path fill-rule="evenodd" d="' + IC[k] + '"/>') + "</symbol>"; }).join("") + "</svg>";
  document.body.appendChild(lib);
  // 等待區先把圖載好，進到牌桌就不會一張一張跳出來
  var want = {}, done = 0;
  function img(n) { return D + n + ".webp" + Q; }
  function load(L) { L.forEach(function (n) { if (want[n]) return; want[n] = 1; var m = new Image(); m.onload = m.onerror = function () { done++; tell(); }; m.src = img(n); }); tell(); }
  function pct() { var n = Object.keys(want).length; return n ? done / n : 1; }
  function tell() { var e = document.getElementById("fzLoad"); if (e) e.style.transform = "scaleX(" + Math.max(.04, pct()).toFixed(3) + ")"; }
  // 角色大圖外面的掃描框
  var HUD = '<svg class="fz-hud" viewBox="0 0 222 222" aria-hidden="true"><path stroke-width="2" d="M0 40V26L26 0H60M222 150V164M162 222H8L0 214V180M222 60V0H176"/><path stroke-width="1" stroke-opacity=".6" d="M0 60V160M76 0H160"/><path stroke-width="3" d="M0 92V128M100 0H134"/><g stroke="#0A0F12" stroke-opacity=".55" stroke-width="1.2"><path d="M58 70V56H72M164 56H178V70M178 150V164H164M72 164H58V150"/></g></svg>';
  window.MK_FS = {
    ic: function (n, c) { return '<svg class="fi' + (c ? " " + c : "") + '" viewBox="0 0 240 240" aria-hidden="true"><use href="#fzi-' + n + '"/></svg>'; },
    // 座位用的頭像（圓形、臉在中間）；還沒挑角色時是問號
    face: function (k) { return k ? '<span class="fz-face"><img src="' + D + "c-" + k + ".webp" + Q + '" alt="" draggable="false"></span>' : '<span class="fz-face ink"><i>？</i></span>'; },
    // 挑角色、角色資料用的大圖
    pic: function (k) { return '<span class="fz-pic"><img src="' + D + "p-" + k + ".webp" + Q + '" alt="" draggable="false"></span>'; },
    // 功能牌圖：白色圖案、透明底，顏色由網頁上
    art: function (f) { return '<span class="fz-art" style="--u:url(' + D + "f-" + f + ".webp" + Q + ')"></span>'; },
    // 角色檔案的人像：掃描光＋定位框
    scan: function (k) { return '<span class="fz-scan"><span class="im"><img src="' + img("p-" + k) + '" alt="" draggable="false"></span>' + HUD + "</span>"; },
    // 身分的大標誌：外圈是六角網線
    emblem: function (id, col) {
      var P = "120,-14 214,38 238,132 196,214 120,254 44,214 2,132 26,38".split(" "), d = IC[id] || "";
      return '<svg class="fz-em" viewBox="0 0 240 240" aria-hidden="true" style="--c:' + col + '"><defs><pattern id="fzSl" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 1h4" stroke="' + col + '" stroke-width="2.6"/></pattern></defs><path class="w" d="M' + P.join("L") + 'Z"/>' + P.map(function (p) { var q = p.split(","); return '<path class="w2" d="M' + p + 'L120 120"/><circle cx="' + q[0] + '" cy="' + q[1] + '" r="2.4"/>'; }).join("") + '<path class="bk" d="' + d + '"/><path class="ln" d="' + d + '" fill="url(#fzSl)"/></svg>';
    },
    load: load, loaded: tell,
    logo: function () { return '<svg class="fz-lg" viewBox="0 0 262 100" role="img" aria-label="風聲"><path d="M30 14H66L53 30H37L26 43H6zM40 88H4L17 72H33L44 59H64zM20 47H46L50 55H24z"/><g transform="translate(72 2) skewX(-9) translate(8 0)"><path d="' + LOGO + '"/></g></svg>'; },
  };
})();
