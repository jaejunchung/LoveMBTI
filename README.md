# 애인의 MBTI 이상형

MBTI가 "나는 어떤 사람인가"를 묻는다면, 이 테스트는 "나는 어떤 사람을 견딜 수 있는가"를 묻습니다.
연애 밸런스 게임에서 **더 화나는 쪽**을 고르면, 내가 바라는 애인의 네 글자가 나옵니다.
문항은 모두 40개이고, 시작 화면에서 **빠른 테스트(20문항)**와 **정밀 테스트(40문항)** 중에 고를 수 있습니다.

**데모:** https://jaejunchung.github.io/LoveMBTI/

---

## 구성

```
LoveMBTI/
├── index.html                  단일 파일 웹 앱 (HTML + CSS + JS 전부 포함)
├── assets/og-image.png         카카오톡·트위터 공유 미리보기 이미지 (1200×630)
├── docs/questions.md           20문항 원문과 채점표
├── .github/workflows/deploy.yml  GitHub Actions 자동 배포
├── .nojekyll                   Jekyll 빌드 비활성화
├── LICENSE
└── README.md
```

빌드 도구나 패키지 의존성이 없습니다. 외부에서 불러오는 것은 Google Fonts(Gowun Batang, IBM Plex Sans KR) 하나뿐이고, 나머지 CSS·JS·데이터는 `index.html` 안에 전부 들어 있습니다. 파일을 더블클릭해도 그대로 동작합니다.

## 배포

### 방법 1 — 브랜치에서 바로 배포 (가장 간단)

1. 저장소 **Settings → Pages**
2. **Source**를 `Deploy from a branch`로 두고, 브랜치 `main` / 폴더 `/ (root)` 선택
3. 저장하면 1~2분 뒤 `https://jaejunchung.github.io/LoveMBTI/` 가 열립니다

이 방식을 쓸 경우 `.github/workflows/deploy.yml`은 필요 없으니 삭제해도 됩니다.

### 방법 2 — GitHub Actions로 배포

1. 저장소 **Settings → Pages → Source**를 `GitHub Actions`로 변경
2. `main`에 푸시할 때마다 `deploy.yml`이 자동으로 배포합니다

### 방법 3 — Netlify / Vercel

저장소를 연결하거나 폴더를 드래그 앤 드롭합니다. 빌드 명령은 비우고, 배포 디렉터리는 루트(`.`)로 지정하면 됩니다.

### 업로드 명령

```bash
git clone https://github.com/jaejunchung/LoveMBTI.git
cd LoveMBTI
# 받은 파일들을 이 폴더에 복사한 뒤
git add .
git commit -m "애인의 MBTI 이상형 테스트 페이지 추가"
git push origin main
```

## 채점 방식

핵심은 **선택의 방향**입니다. "더 화나는 쪽"을 고른다는 것은 그 유형을 싫어한다는 뜻이므로, 고른 선택지의 **반대 성향**에 1점이 갑니다. A가 N형 애인을 묘사한다면, A를 고를 때 점수는 S로 갑니다.

**동점은 구조적으로 나오지 않습니다.** 축별 총점을 항상 홀수로 맞춰뒀기 때문입니다.

| 축 | 빠른(20문항) | 정밀(40문항) | 가중치 문항 |
|---|---|---|---|
| E / I | 5문항 5점 | 10문항 11점 | 22번 (주말) |
| N / S | 5문항 5점 | 10문항 11점 | 28번 (대화) |
| T / F | 5문항 5점 | 10문항 11점 | 32번 (상담) |
| J / P | 5문항 5점 | 10문항 11점 | 36번 (시간) |

빠른 버전은 축당 5문항이라 그대로 홀수입니다. 정밀 버전은 축당 10문항(짝수)이 되므로, 축의 성격을 가장 선명하게 가르는 문항 하나에 2점 가중치를 주어 11점으로 맞췄습니다. 가중치 문항은 전부 심화 문항 쪽에 있어서 빠른 버전의 점수 체계는 그대로입니다.

문항별 전체 목록과 선택지별 점수는 [`docs/questions.md`](docs/questions.md)에 정리되어 있습니다.

결과 화면에는 네 글자, 유형 설명, 축별 점수 막대, 조심할 점, 네 글자를 모두 뒤집어 계산한 "가장 못 견디는 애인", 그리고 내가 고른 20개의 기록이 표시됩니다.

## 문항·문구 수정하기

`index.html` 안 `<script>` 블록 상단의 `Q` 배열이 설문 전체입니다.

```js
{core:true, tag:"선물", axis:"NS", title:"애인이 100일 기념으로 준 선물",
 a:{t:"밤새 종이로 접은 목걸이를 ...", s:"S"},
 b:{t:"당근에서 산 걸 숨기고 ...",   s:"N"}}
```

- `core` — 빠른 테스트(20문항)에도 포함되는 문항. 없으면 정밀 테스트에서만 나옵니다
- `tag` — 문항 위에 뜨는 주제 꼬리표
- `axis` — 이 문항이 속한 축
- `w` — 가중치. 없으면 1점이고, 축마다 하나씩 `w:2`가 걸려 있습니다
- `t` — 선택지 문구
- `s` — **그 선택지를 골랐을 때 올라가는 점수**(= 반대 성향)

문항을 추가하거나 뺄 때는 두 모드 각각에서 **축별 총점이 홀수**인지 확인하세요. 축당 문항이 짝수가 되면 가중치 문항 하나로 홀수를 맞추면 됩니다.
16개 유형의 설명은 같은 스크립트의 `TYPES` 객체에 있습니다.

색과 글꼴은 `<style>` 최상단 `:root`의 토큰만 바꾸면 전체에 반영됩니다. 다크 모드 값은 `@media (prefers-color-scheme: dark)`와 `:root[data-theme="dark"]` 두 블록에 같이 들어 있으니 함께 수정하세요.

## 참고

재미로 만든 설문입니다. 네 글자는 상대를 평가하는 기준이 아니라, 내가 무엇을 못 견디는지 알아보는 참고용입니다.

## 커뮤니티 밸런스 게임 (`community.html`)

로그인 없는 익명 커뮤니티입니다. 누구나 밸런스 질문을 올리고, A/B 중 **더 화나는 쪽**을 고르면 선택 비율(%)이 보이며, 질문마다 토론 댓글을 남길 수 있습니다.

- 백엔드: `api/` 폴더의 Vercel 서버리스 함수 + Upstash Redis
- 최초 설정: Vercel 대시보드 → 프로젝트 → **Storage** → **Upstash for Redis**(무료) 생성 후 이 프로젝트에 연결 → 재배포
  (`KV_REST_API_URL`, `KV_REST_API_TOKEN` 환경 변수가 자동으로 들어갑니다)
- 중복 투표 방지: 브라우저마다 익명 id를 만들어 질문당 1표
- 신고: 서로 다른 신고 3건이 쌓이면 자동 숨김
- 도배 방지: IP당 시간당 질문 5개, 댓글 30개
- 데이터는 지워지지 않고 계속 쌓입니다. `GET /api/weekly?days=7` 로 최근 1주일 치를 숨김·신고 수와 함께 볼 수 있습니다.

| 경로 | 설명 |
|---|---|
| `GET /api/questions?sort=new\|hot&offset=0` | 질문 목록 |
| `POST /api/questions` | 질문 등록 `{title, a, b, nick}` |
| `POST /api/vote` | 투표 `{id, side, voter}` |
| `GET/POST /api/comments` | 토론 댓글 |
| `POST /api/report` | 신고 `{type: "q"\|"c", id, voter}` |
| `GET /api/weekly` | 운영자 주간 보고용 |
