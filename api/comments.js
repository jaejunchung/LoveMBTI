// GET  /api/comments?id=12              질문 12의 토론 댓글 (숨김 제외, 최신순 100개)
// POST /api/comments {id, text, nick, side}  댓글 남기기. side는 댓글 쓴 사람이 고른 쪽(a/b, 없으면 빈 값)
"use strict";
var L = require("./_lib");

module.exports = async function(req, res){
  if (!L.guard(req, res, ["GET", "POST"])) return;
  try {
    if (req.method === "GET"){
      var qid = String((req.query || {}).id || "");
      if (!L.validNum(qid)) return L.send(res, 400, { error: "잘못된 id" });
      var ids = await L.cmd("LRANGE", "q:" + qid + ":cs", 0, 99);
      if (!ids || !ids.length) return L.send(res, 200, { comments: [] });
      var rows = await L.pipeline(ids.map(function(cid){ return ["HGETALL", "c:" + cid]; }));
      var list = rows.map(L.hashToObj)
        .filter(function(o){ return o && o.hidden !== "1"; })
        .map(L.publicComment);
      return L.send(res, 200, { comments: list });
    }

    var b = req.body || {};
    var id = String(b.id || "");
    var text = L.cleanMultiline(b.text, 300);
    var nick = L.clean(b.nick, 12) || "익명";
    var side = b.side === "a" || b.side === "b" ? b.side : "";
    if (!L.validNum(id)) return L.send(res, 400, { error: "잘못된 요청입니다." });
    if (text.length < 1) return L.send(res, 400, { error: "내용을 적어 주세요." });
    var q = await L.cmd("HGET", "q:" + id, "hidden");
    if (q === null) return L.send(res, 404, { error: "없는 질문입니다." });
    if (q === "1") return L.send(res, 403, { error: "숨겨진 질문에는 댓글을 달 수 없습니다." });
    if (!(await L.rateOk(req, "comment"))) return L.send(res, 429, { error: "잠시 쉬었다가 남겨 주세요." });

    var cid = await L.cmd("INCR", "seq:c");
    var ts = Date.now();
    await L.pipeline([
      ["HSET", "c:" + cid, "id", cid, "qid", id, "nick", nick, "text", text, "side", side, "ts", ts, "rp", 0, "hidden", 0],
      ["LPUSH", "q:" + id + ":cs", cid],
      ["HINCRBY", "q:" + id, "cc", 1],
      ["ZADD", "cs:new", ts, cid]
    ]);
    return L.send(res, 201, { comment: L.publicComment({ id: cid, nick: nick, text: text, side: side, ts: ts }) });
  } catch (e){
    console.error(e);
    return L.send(res, 500, { error: "서버 오류가 났습니다." });
  }
};
