// Firebase 資料庫規則：管理頁「資料庫規則」複製出來的內容，也給 test/fakefb.js 測試用。
// 遊戲用匿名登入，玩家代號就是登入後的 uid，所以規則分得出誰是誰：
//   房主：整間房可以讀寫。其他玩家：只能讀自己的畫面、只能用自己的名義送出動作。沒進房間的人：只查得到房間在不在。
function MK_DB_RULES(uid) {
  var admin = "auth != null && auth.uid === '" + uid + "'";
  var inRoom = "root.child('rooms/' + $code + '/players/' + auth.uid).exists()";
  var no = { ".validate": false };
  function str(n) { return { ".validate": "newData.isString() && newData.val().length <= " + n }; }
  var time = { ".validate": "newData.isNumber() && newData.val() <= now" };
  return {
    rules: {
      songs: {
        ".read": true,
        ".write": admin,
        // 旋律：歌要先在曲庫裡，而且還沒有旋律，玩家才能補
        "$id": { melody: { ".write": "auth != null && !data.exists() && data.parent().child('title').exists() && newData.isString() && newData.val().length < 20000" } }
      },
      previews: {
        ".read": true,
        ".write": admin,
        "$id": { ".write": "auth != null && !data.exists() && $id.matches(/^[a-z]+[0-9]+_b[0-9a-f]{6,10}$/) && newData.isString() && newData.val().length < 600 && (newData.val().matches(/^(1|nf[0-9]+)$/) || newData.val().beginsWith('{\"dz\":') || newData.val().beginsWith('{\"u\":\"https://audio-ssl.itunes.apple.com/'))" }
      },
      melodies: {
        ".read": true,
        ".write": admin,
        "$id": { ".write": "auth != null && !data.exists() && $id.matches(/^b[0-9a-f]{6,12}_v[0-9]+$/) && newData.isString() && newData.val().length < 20000" }
      },
      kwidx: { ".read": true, ".write": admin },
      rooms: {
        "$code": {
          ".read": "auth != null && data.child('meta/host').val() === auth.uid",
          // 房主；或是開新房間（這個房號沒人用，或六小時沒有動靜）；或是清掉超過一天沒人用的房間
          ".write": "auth != null && ((!newData.exists() && data.child('meta/hb').exists() && data.child('meta/hb').val() < now - 86400000) || ($code.matches(/^[0-9]{6}$/) && (data.child('meta/host').val() === auth.uid || ((!data.child('meta/hb').exists() || data.child('meta/hb').val() < now - 21600000) && newData.child('meta/host').val() === auth.uid))))",
          meta: {
            ".read": "auth != null",
            // 接手房主：房主超過 15 秒沒有回應，房裡的人才能接
            ".write": "auth != null && " + inRoom + " && data.child('hb').val() < now - 15000 && newData.child('host').val() === auth.uid",
            ".validate": "newData.hasChildren(['host', 'hb'])",
            host: str(60), hb: time, created: time, "$other": no
          },
          players: {
            ".read": "auth != null && data.child(auth.uid).exists()",
            "$pid": {
              ".read": "auth != null && auth.uid === $pid",
              ".write": "auth != null && auth.uid === $pid && root.child('rooms/' + $code + '/meta').exists()",
              ".validate": "newData.hasChildren(['name', 'joined', 'seen'])",
              name: str(40), joined: time, seen: time, "$other": no
            }
          },
          view: {
            "$pid": {
              ".read": "auth != null && auth.uid === $pid",
              ".write": "auth != null && auth.uid === $pid && !newData.exists()",
              ".validate": "newData.isString() && newData.val().length < 200000"
            }
          },
          engine: { ".validate": "newData.isString() && newData.val().length < 600000" },
          actions: {
            "$id": {
              ".write": "auth != null && !data.exists() && newData.child('pid').val() === auth.uid && " + inRoom,
              ".validate": "newData.hasChildren(['t', 'pid', 'ts'])",
              t: str(20), pid: str(60), ts: time,
              "$f": { ".validate": "!newData.isString() || newData.val().length <= 20000", "$g": { ".validate": "!newData.isString() || newData.val().length <= 2000" } }
            }
          },
          canvas: {
            ".read": "auth != null && " + inRoom,
            "$key": {
              ".write": "auth != null && $key.length <= 80 && " + inRoom,
              "$stroke": { ".validate": "newData.isString() && newData.val().length <= 8000" }
            }
          },
          "$other": no
        }
      },
      clock: { "$id": { ".read": "auth != null && auth.uid === $id", ".write": "auth != null && auth.uid === $id && newData.val() === now" } }
    }
  };
}
if (typeof module !== "undefined") module.exports = MK_DB_RULES;
