// 風聲：圖片和圖示。圖檔由 tools/fs_art.py 從美術原圖整理出來（src/fs/img/），圖示的向量在 icons.js
(function () {
  var D = "fs/img/", Q = "?v=@@FS_V@@", IC = window.MK_FS_ICONS || {};
  var LOGO = "M27 6 21 42C18 57 14 77 1 90C4 92 10 96 12 98C25 83 31 59 34 42L39 19H85C77 62 71 98 87 98C93 98 97 92 101 80C99 77 96 72 95 68C93 76 92 82 91 82C87 82 94 46 102 6ZM46 50H50L48 58H44ZM62 50H66L64 58H61ZM40 22 38 34H52L52 39H37L32 69H46L45 77L26 78L25 91L63 88C64 90 64 92 64 94L76 90C76 84 75 76 73 69H74L79 39H64L65 34H80L82 22ZM61 71 62 76 57 76 59 69H69ZM139 2 138 6H122L121 13H137L136 15H123L122 22H161L162 15H149L150 13H165L167 6H151L152 2ZM108 81 107 91H169L167 98H182L183 91H196L198 81H185L189 58H200L201 48H199C201 45 204 41 206 39C202 39 198 38 194 38C198 34 202 30 205 25L200 23H203C205 23 207 23 209 22C209 20 209 17 210 14C208 14 205 15 204 15C203 15 202 15 202 15C200 15 200 14 201 12L202 4H173L172 9C172 13 170 16 162 18C163 19 164 21 166 23L164 30H172L166 32C168 34 169 36 171 38C167 38 163 39 159 39C160 41 161 45 162 48H124C126 46 128 44 129 41H158L161 24H122L121 31C120 35 119 40 113 45C114 45 116 46 118 48H117L115 58H126L122 81ZM132 31H135L135 35H131L132 31ZM145 31H149L148 35H145ZM188 30C186 31 184 33 182 34C180 33 179 31 178 30ZM175 23C179 20 181 17 182 14H189C188 18 189 22 193 23ZM181 44C184 46 188 47 192 48H169C173 47 177 46 181 44ZM140 58H175L174 60H140ZM138 68H173L172 70H138ZM137 79H171L170 81H136Z";
  // 圖示放成一份共用的圖庫，畫面上只引用名字，重畫時比較輕
  var lib = document.createElement("div"); lib.hidden = true; lib.style.display = "none";
  lib.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg">' + Object.keys(IC).map(function (k) { return '<symbol id="fzi-' + k + '" viewBox="0 0 240 240"><path fill-rule="evenodd" d="' + IC[k] + '"/></symbol>'; }).join("") + "</svg>";
  document.body.appendChild(lib);
  // 中心狀態框後面的刻度環：外圈、內圈各自慢慢轉
  function arc(r, a, b) { function q(t) { t = t * Math.PI / 180; return (100 + r * Math.cos(t)).toFixed(1) + " " + (100 + r * Math.sin(t)).toFixed(1); } return "M" + q(a) + "A" + r + " " + r + " 0 " + (b - a > 180 ? 1 : 0) + " 1 " + q(b); }
  var RING = '<svg class="fz-rg a" viewBox="0 0 200 200" aria-hidden="true"><circle r="94" cx="100" cy="100" stroke-width="1"/><path stroke-width="5" d="' + arc(94, -62, -28) + arc(94, 58, 92) + arc(94, 178, 212) + '"/><path stroke-width="2" d="' + arc(98.5, -20, 44) + arc(98.5, 220, 284) + '"/></svg>' +
    '<svg class="fz-rg b" viewBox="0 0 200 200" aria-hidden="true"><circle r="84" cx="100" cy="100" stroke-width="6" stroke-dasharray="1.4 5.93"/><path stroke-width="1.5" d="' + arc(77, 10, 100) + arc(77, 130, 220) + arc(77, 250, 340) + '"/></svg>';
  window.MK_FS = {
    ic: function (n, c) { return '<svg class="fi' + (c ? " " + c : "") + '" viewBox="0 0 240 240" aria-hidden="true"><use href="#fzi-' + n + '"/></svg>'; },
    // 座位用的頭像（圓形、臉在中間）；還沒挑角色時是問號
    face: function (k) { return k ? '<span class="fz-face"><img src="' + D + "c-" + k + ".webp" + Q + '" alt="" draggable="false"></span>' : '<span class="fz-face ink"><i>？</i></span>'; },
    // 挑角色、角色資料用的大圖
    pic: function (k) { return '<span class="fz-pic"><img src="' + D + "p-" + k + ".webp" + Q + '" alt="" draggable="false"></span>'; },
    // 功能牌圖：白色圖案、透明底，顏色由網頁上
    art: function (f) { return '<span class="fz-art" style="--u:url(' + D + "f-" + f + ".webp" + Q + ')"></span>'; },
    ring: function () { return RING; },
    logo: function () { return '<svg class="fz-lg" viewBox="0 0 262 100" role="img" aria-label="風聲"><path d="M30 14H66L53 30H37L26 43H6zM40 88H4L17 72H33L44 59H64zM20 47H46L50 55H24z"/><g transform="translate(72 2) skewX(-9) translate(8 0)"><path d="' + LOGO + '"/></g></svg>'; },
  };
})();
