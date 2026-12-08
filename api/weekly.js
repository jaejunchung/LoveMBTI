// GET /api/weekly?days=7
// 운영자 주간 보고용. 최근 N일(기본 7, 최대 31) 동안 올라온 질문과 댓글을 숨김 여부·신고 수와 함께 돌려준다.
// 데이터는 지워지지 않고 계속 쌓이며, 이 경로는 기간만 잘라 보여준다.
"use strict";
var L = require("./_lib");

module.exports = async function(req, res){
  if (!L.guard(req, res, ["GET"])) return;
  try {
    var days = Number((req.query || {}).days || 7);
    if (!(days >= 1 && days <= 31)) days = 7;
    var since = Date.now() - days * 86400000;

    var r = await L.pipeline([
      ["ZRANGE", "qs:new", "+inf", since, "BYSCORE", "REV"],
      ["ZRANGE", "cs:new", "+inf", since, "BYSCORE", "REV"],
      ["ZCARD", "qs:new"],
      ["ZCARD", "cs:new"]
    ]);
    var qids = r[0] || [], cids = r[1] || [];

    var qrows = qids.length ? await L.pipeline(qids.map(function(id){ return ["HGETALL", "q:" + id]; })) : [];
    var crows = cids.length ? await L.pipeline(cids.map(function(id){ return ["HGETALL", "c:" + id]; })) : [];

    var questions = qrows.map(L.hashToObj).filter(Boolean).map(function(o){
      var p = L.publicQuestion(o);
      p.reports = Number(o.rp || 0); p.hidden = o.hidden === "1";
      return p;
    });
    var comments = crows.map(L.hashToObj).filter(Boolean).map(function(o){
      var p = L.publicComment(o);
      p.qid = Number(o.qid); p.reports = Number(o.rp || 0); p.hidden = o.hidden === "1";
      return p;
    });

    return L.send(res, 200, {
      days: days, since: since,
      totals: { questions: r[2], comments: r[3] },
      questions: questions,
      comments: comments
    });
  } catch (e){
    console.error(e);
    return L.send(res, 500, { error: "서버 오류가 났습니다." });
  }
};
