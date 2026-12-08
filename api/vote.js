// POST /api/vote  {id, side:"a"|"b", voter}
// 같은 브라우저(voter)는 한 질문에 한 번만 투표된다. 응답으로 현재 비율을 돌려준다.
"use strict";
var L = require("./_lib");

module.exports = async function(req, res){
  if (!L.guard(req, res, ["POST"])) return;
  try {
    var b = req.body || {};
    var id = String(b.id || "");
    var side = b.side === "a" ? "a" : b.side === "b" ? "b" : null;
    if (!L.validNum(id) || !side || !L.validId(b.voter)){
      return L.send(res, 400, { error: "잘못된 요청입니다." });
    }
    var exists = await L.cmd("EXISTS", "q:" + id);
    if (!exists) return L.send(res, 404, { error: "없는 질문입니다." });
    if (!(await L.rateOk(req, "vote"))) return L.send(res, 429, { error: "너무 빨리 누르고 있어요." });

    var added = await L.cmd("SADD", "q:" + id + ":voters", b.voter);
    if (added === 1){
      await L.pipeline([
        ["HINCRBY", "q:" + id, "v" + side, 1],
        ["ZINCRBY", "qs:hot", 1, id]
      ]);
    }
    var r = await L.cmd("HMGET", "q:" + id, "va", "vb");
    return L.send(res, 200, { va: Number(r[0] || 0), vb: Number(r[1] || 0), already: added !== 1 });
  } catch (e){
    console.error(e);
    return L.send(res, 500, { error: "서버 오류가 났습니다." });
  }
};
