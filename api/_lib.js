// 커뮤니티 밸런스 게임 공용 도우미.
// Vercel이 파일 이름이 _로 시작하는 파일은 API 경로로 만들지 않으므로 여기에 공용 코드를 둔다.
//
// 저장소: Upstash Redis (Vercel → Storage → Upstash for Redis 로 연결하면 환경 변수가 자동으로 들어온다)
// 데이터 구조
//   q:{id}            해시  id, title, a, b, nick, ts, va, vb, cc(댓글 수), rp(신고 수), hidden
//   q:{id}:voters     셋    투표한 익명 브라우저 id (중복 투표 방지)
//   q:{id}:cs         리스트 댓글 id (최신이 앞)
//   c:{id}            해시  id, qid, nick, text, side, ts, rp, hidden
//   rp:q:{id}, rp:c:{id}  셋 신고한 익명 id (중복 신고 방지)
//   qs:new / qs:hot   정렬 셋 (등록 시각 / 총 투표수)
//   seq:q, seq:c      id 카운터
//   rl:{action}:{ip}  요청 속도 제한 카운터

"use strict";

// 연결할 때 접두사를 KV(권장)로 두면 KV_REST_API_URL, 기본값 STORAGE로 두면 STORAGE_REST_API_URL 이 생긴다. 둘 다 받는다.
var URL_ = process.env.KV_REST_API_URL || process.env.STORAGE_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
var TOKEN = process.env.KV_REST_API_TOKEN || process.env.STORAGE_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

var HIDE_AT = 3;          // 서로 다른 신고 3건이면 자동으로 숨김
var LIMITS = {            // 시간당 요청 상한 (IP 기준)
  question: 5,
  comment: 30,
  vote: 300,
  report: 30
};

function configured(){ return Boolean(URL_ && TOKEN); }

async function pipeline(cmds){
  var res = await fetch(URL_ + "/pipeline", {
    method: "POST",
    headers: { Authorization: "Bearer " + TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify(cmds)
  });
  if (!res.ok) throw new Error("redis " + res.status);
  var out = await res.json();
  return out.map(function(r){
    if (r.error) throw new Error(r.error);
    return r.result;
  });
}

async function cmd(){
  var r = await pipeline([Array.prototype.slice.call(arguments)]);
  return r[0];
}

function hashToObj(arr){
  if (!arr || !arr.length) return null;
  var o = {};
  for (var i = 0; i < arr.length; i += 2) o[arr[i]] = arr[i + 1];
  return o;
}

function clean(s, max){
  if (typeof s !== "string") return "";
  s = s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").replace(/\s+/g, " ").trim();
  return s.slice(0, max);
}

function cleanMultiline(s, max){
  if (typeof s !== "string") return "";
  s = s.replace(/[\u0000-\u0009\u000B\u000C\u000E-\u001F\u007F]/g, "").replace(/\r\n?/g, "\n");
  s = s.replace(/\n{3,}/g, "\n\n").trim();
  return s.slice(0, max);
}

function validId(s){ return typeof s === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(s); }
function validNum(s){ return /^\d{1,10}$/.test(String(s)); }

function clientIp(req){
  var xf = req.headers["x-forwarded-for"] || "";
  return (xf.split(",")[0] || req.headers["x-real-ip"] || "unknown").trim();
}

// true 면 통과, false 면 한도 초과
async function rateOk(req, action){
  var key = "rl:" + action + ":" + clientIp(req);
  var r = await pipeline([["INCR", key], ["EXPIRE", key, 3600, "NX"]]);
  return r[0] <= LIMITS[action];
}

function publicQuestion(o){
  if (!o) return null;
  return {
    id: Number(o.id), title: o.title, a: o.a, b: o.b, nick: o.nick || "익명",
    ts: Number(o.ts), va: Number(o.va || 0), vb: Number(o.vb || 0), cc: Number(o.cc || 0)
  };
}

function publicComment(o){
  if (!o) return null;
  return { id: Number(o.id), nick: o.nick || "익명", text: o.text, side: o.side || "", ts: Number(o.ts) };
}

function send(res, status, body){
  res.setHeader("Cache-Control", "no-store");
  res.status(status).json(body);
}

function guard(req, res, methods){
  if (!configured()){
    send(res, 503, { error: "커뮤니티 저장소가 아직 연결되지 않았습니다." });
    return false;
  }
  if (methods.indexOf(req.method) === -1){
    res.setHeader("Allow", methods.join(", "));
    send(res, 405, { error: "허용되지 않은 요청입니다." });
    return false;
  }
  return true;
}

module.exports = {
  HIDE_AT: HIDE_AT, pipeline: pipeline, cmd: cmd, hashToObj: hashToObj,
  clean: clean, cleanMultiline: cleanMultiline, validId: validId, validNum: validNum,
  rateOk: rateOk, publicQuestion: publicQuestion, publicComment: publicComment,
  send: send, guard: guard
};
