// GET  /api/questions?sort=new|hot&offset=0   목록 (숨김 제외, 20개씩)
// GET  /api/questions?id=12                    한 개
// POST /api/questions  {title, a, b, nick, voter}  새 밸런스 질문 등록
"use strict";
var L = require("./_lib");

var PAGE = 20;

async function loadMany(ids){
  if (!ids.length) return [];
  var rows = await L.pipeline(ids.map(function(id){ return ["HGETALL", "q:" + id]; }));
  return rows.map(L.hashToObj).filter(function(o){ return o && o.hidden !== "1"; }).map(L.publicQuestion);
}

module.exports = async function(req, res){
  if (!L.guard(req, res, ["GET", "POST"])) return;
  try {
    if (req.method === "GET"){
      var q = req.query || {};
      if (q.id !== undefined){
        if (!L.validNum(q.id)) return L.send(res, 400, { error: "잘못된 id" });
        var one = await loadMany([q.id]);
        if (!one.length) return L.send(res, 404, { error: "없는 질문이거나 숨겨진 질문입니다." });
        return L.send(res, 200, { question: one[0] });
      }
      var sort = q.sort === "hot" ? "hot" : "new";
      var offset = L.validNum(q.offset || "0") ? Number(q.offset || 0) : 0;
      var ids = await L.cmd("ZRANGE", "qs:" + sort, offset, offset + PAGE - 1, "REV");
      var list = await loadMany(ids || []);
      return L.send(res, 200, { questions: list, next: (ids || []).length === PAGE ? offset + PAGE : null });
    }

    // POST: 새 질문
    var b = req.body || {};
    var title = L.clean(b.title, 40);
    var a = L.clean(b.a, 120);
    var bb = L.clean(b.b, 120);
    var nick = L.clean(b.nick, 12) || "익명";
    if (title.length < 2 || a.length < 4 || bb.length < 4){
      return L.send(res, 400, { error: "상황 제목과 A·B 두 유형을 모두 적어 주세요." });
    }
    if (a === bb) return L.send(res, 400, { error: "A와 B가 같습니다." });
    if (!(await L.rateOk(req, "question"))){
      return L.send(res, 429, { error: "잠시 후에 다시 올려 주세요. (한 시간에 5개까지)" });
    }
    var id = await L.cmd("INCR", "seq:q");
    var ts = Date.now();
    await L.pipeline([
      ["HSET", "q:" + id, "id", id, "title", title, "a", a, "b", bb, "nick", nick,
        "ts", ts, "va", 0, "vb", 0, "cc", 0, "rp", 0, "hidden", 0],
      ["ZADD", "qs:new", ts, id],
      ["ZADD", "qs:hot", 0, id]
    ]);
    return L.send(res, 201, { question: L.publicQuestion({ id: id, title: title, a: a, b: bb, nick: nick, ts: ts }) });
  } catch (e){
    console.error(e);
    return L.send(res, 500, { error: "서버 오류가 났습니다." });
  }
};
