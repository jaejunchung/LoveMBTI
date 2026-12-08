// POST /api/report {type:"q"|"c", id, voter}
// 서로 다른 익명 id에서 신고가 HIDE_AT(3)건 쌓이면 자동으로 숨긴다. 숨긴 글은 주간 보고에 따로 표시된다.
"use strict";
var L = require("./_lib");

module.exports = async function(req, res){
  if (!L.guard(req, res, ["POST"])) return;
  try {
    var b = req.body || {};
    var type = b.type === "q" ? "q" : b.type === "c" ? "c" : null;
    var id = String(b.id || "");
    if (!type || !L.validNum(id) || !L.validId(b.voter)) return L.send(res, 400, { error: "잘못된 요청입니다." });
    var key = type + ":" + id;
    if (!(await L.cmd("EXISTS", key))) return L.send(res, 404, { error: "없는 글입니다." });
    if (!(await L.rateOk(req, "report"))) return L.send(res, 429, { error: "잠시 후에 다시 시도해 주세요." });

    var added = await L.cmd("SADD", "rp:" + key, b.voter);
    if (added === 1){
      var n = await L.cmd("HINCRBY", key, "rp", 1);
      if (n >= L.HIDE_AT){
        await L.cmd("HSET", key, "hidden", 1);
        if (type === "c"){
          var qid = await L.cmd("HGET", key, "qid");
          if (qid) await L.cmd("HINCRBY", "q:" + qid, "cc", -1);
        }
      }
    }
    return L.send(res, 200, { ok: true });
  } catch (e){
    console.error(e);
    return L.send(res, 500, { error: "서버 오류가 났습니다." });
  }
};
