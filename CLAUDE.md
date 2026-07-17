# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

**로딩 낚시터** (구 "await 낚시터") — AI 코딩 에이전트에게 코드를 맡기고 3~5분을 기다리는 개발자를 위한 힐링 픽셀아트 낚시 웹게임. 개발자가 밤샘 코딩 끝에 잠들어 **꿈속 낚시터**로 들어가는 스토리 프레임: 인트로(개발자의 방) → 꿈속 낚시 → 8마리 후 꿈에서 깨기 → 방 복귀 → 모니터 클릭(재코딩 사이클) → 재진입 루프. 낚이는 것은 **'개발 꿀팁' 카드**와 **'잘못된 개발 습관' 카드**(놓아주되 '주의 어종' 등록). 스테이지를 클리어(카드 8종)하면 **탈것**을 확정 획득한다.

**스테이지 5개 체계:** 1 숲속 호숫가(로그/디버깅) → 2 노을 갈대 습지(AI에게 지시하는 법) → 3 밤 설원 빙호(개발 습관/협업) → 4 용암 낚시터(성능·보안·테스트) → 5 구름 위 초승달 낚시터(설계·AI 에이전트 심화). 카드 총 65종 = 일반 60종(스테이지당 꿀팁 8+나쁜습관 4) + **전설 5종**(스테이지당 1종, type "legend" — 테마의 정수를 담은 궁극 꿀팁). 해금은 직전 스테이지 **일반 카드 8종** 수집(전설은 보너스, 진행 조건 아님). 스테이지5 클리어 시 **스테이지6 "출시 예정" 티저**가 뜨고, 이후 꿈 진입은 1~5 랜덤 스테이지에서 시작. 카드 추첨은 **개발 모드(중복 없이 순차 소진, 전량 수집 스테이지는 반복 낚기 — 도감 중복 등록 없음)** — `lib/config.ts`의 `DEV_DRAW_MODE`로 전환.

**전설 물고기 시스템 (lib/config.ts):** 매 낚기마다 `LEGEND_RATE`(3%) **우선 판정**(개발 모드 순차 소진과 별개 롤, 이미 잡은 전설 제외). 획득 순간: 금빛 플래시(`.anim-legend-flash`) + 반짝 파티클 + "전설의 어종이다!" + 전용 획득음(`playLegend` — 웅장+힐링톤 합성). 팝업/도감은 금테 강조, 미수집 전설은 도감에 금테 실루엣 "★ ???" (꿀팁 탭 각 스테이지 섹션 맨 앞). 수집률(65종)에 포함. 검증용 강제 트리거 `DEV_FORCE_LEGEND`(다음 낚기가 반드시 전설 — 평소 false 유지). 어종: 황금로그잉어/노을프롬프트용/오로라기록고래/마그마심장거북제왕/은하수달빛고래.

**절대 규칙:**
- 로그인 · 랭킹 · 경쟁 요소는 **절대 넣지 않는다.**
- DB 없음. 모든 저장은 localStorage.
- Next.js 14 유지. **Next.js 15로 올리지 말 것.** 어떤 라이브러리든 메이저 업그레이드는 임의로 하지 않는다.
- 톤: 위트있고 살짝 시니컬하되 힐링을 해치지 않는 수준. 카드 summary는 "위트있는 격언" 톤.
- **dev 서버 실행 중 `npm run build` 금지** — .next 충돌로 청크 500/하이드레이션 사망.

## 기술 스택

- **Framework:** Next.js 14 (App Router) + TypeScript
- **Styling:** Tailwind CSS 3
- **저장소:** localStorage (도감, 스테이지, 설정, 탈것, 세션, 플래그)
- **오디오:** 효과음은 Web Audio API 즉석 합성(`lib/sound.ts`), BGM은 mp3 (아래 규약)

## 개발 명령어

```bash
npm run dev       # http://localhost:3000
npm run build     # 타입 포함 프로덕션 빌드 (dev 서버 켠 채로 돌리지 말 것)
npm run lint
npm run scan:fish # 물고기 이미지 누락 스캔 → CLAUDE.md 마커 섹션 자동 갱신
powershell -File scripts\dev-logged.ps1   # dev 서버를 dev-server.log와 함께 실행 (크래시 조사용)
```

dev 서버 안정화: `next.config.mjs`에서 webpack 워처가 `public/**`(대용량 PNG ~100MB+)을 감시하지 않게 제외했다 — Windows 장시간 구동 크래시 완화.

## 배포 (Cloudflare Pages)

**프로덕션 URL:** https://loading-fishing.pages.dev

정적 export로 빌드해 Cloudflare Pages에 올린다. API 라우트/미들웨어가 없어 정적 export가 안전하다 (`next.config.mjs`의 `output`이 `CF_PAGES` 환경변수가 있을 때만 `"export"`로 전환 — 일반 `npm run build`/`npm run dev`는 기존 동작 그대로 유지).

```bash
# 재배포 (코드 수정 → 커밋 후):
CF_PAGES=1 npm run build && npx wrangler pages deploy out --project-name=loading-fishing
```

(Windows PowerShell에서는 `$env:CF_PAGES=1; npm run build; npx wrangler pages deploy out --project-name=loading-fishing`)

- Vercel 배포는 대용량 에셋(~390MB) 업로드 중 Vercel API(`/v2/files`)가 반복적으로 500 에러를 던져 포기 — Cloudflare Pages로 전환. `.vercelignore`/Vercel 프로젝트 연결(`devsurvival/loading-fishing`)은 남아있으니 필요하면 재시도 가능.
- 배포 출력(`out/`)에는 구버전 백업 에셋(`*/ver1/`)을 포함하지 않는다 — 소스(`public/`)에는 그대로 있고, export 빌드 후 `out/assets/**/ver1`만 제거하고 올린다 (스크립트화하지 않았으니 수동 배포 시 이 단계를 잊지 말 것).
- `DEV_DRAW_MODE`(순차 추첨)와 `?calibrate=1` 보정 모드는 검증 단계이므로 프로덕션에서도 당분간 유지한다.

## 에셋 경로 약속 (이 이름 그대로 참조 — 파일이 생기면 자동으로 사용됨)

에셋이 없으면 도형/그라디언트 폴백으로 렌더링된다 (`components/PixelImage.tsx`). 마젠타(#FF00FF) 배경으로 생성된 스프라이트는 `scripts/remove-magenta.ps1`(파일/폴더 일괄)로 실제 알파 변환 후 투입.

- **스테이지 배경 (통짜 확정):** `public/assets/stage{1..5}/scene.png` (2752×1536) — 수면 밴드는 `data/stages.ts`의 `scene.waterTop/Bottom` (1·4·5 실측 완료, 2·3은 임시값). deco(굴뚝/갈대)는 스테이지1만.
- **낚시꾼:** `public/assets/fisher/{idle,bite,catch}.png` (2048², 크로마키+그려진 낚싯줄 제거본). 106px 렌더. 앵커는 `components/Fisher.tsx`의 `FISHER_ANCHORS` (포즈별). 세 포즈 `<img>`는 **항상 마운트 + visibility 토글** (전환 프레임 폴백 번쩍임 방지 — 이 구조를 깨지 말 것).
- **탈것:** `public/assets/fisher/ride{1..5}.png` (2048², 낚시꾼+탈것 통합 스프라이트, 크로마키+줄 제거본). 스테이지N 클리어(카드 8종) 시 탈것N 확정 획득. 앵커는 `RIDE_ANCHORS`(탈것별 rodTip/center/feet — 초기 실측값, 보정 모드로 미세조정). 탑승 중엔 3포즈 대신 ride 1장: 입질 = `.anim-ride-bounce`(통통) + 느낌표, 캐치 = `.anim-ride-tilt`(젖힘). 1 연잎 방석 / 2 노을 나룻배 / 3 모닥불 유빙 / 4 용암거북 / 5 꿈결 구름 (`RIDE_INFO`).
- **물고기 (카드 1:1):** `public/assets/stage{N}/fish/{카드id}.png` (예: stage1/fish/s1-t1.png) — 카드 60종과 1:1. 로드는 `data/cards.ts`의 `fishSrc(card)`. 없으면 이모지/실루엣 폴백. 누락 목록은 `npm run scan:fish`가 아래 마커 섹션에 자동 정리. 구 fish1~6은 `stage1/fish/ver1/` 백업.
- **인트로 방:** `public/assets/intro/room-tier{1..5}.png` (2752×1536, 캐릭터 없는 배경) + 개발자 오버레이 `dev-{typing,normal,angry,sleep,happy}.png` (2048², 크로마키 처리본). tier1~4는 같은 구도(`ROOM_BASE`), **tier5는 구도가 달라 `ROOM_TIER5` 별도** — `components/Intro.tsx`. dev는 기본 오른쪽(모니터)을 보고 **sleep만 원본이 왼쪽이라 scaleX(-1) 반전** (`DEV_FLIP`).
- **구 커스텀 아이템(hat/glasses/scarf)은 폐지** — 에셋은 `public/assets/items/ver1/` 백업.
- **느낌표:** `public/assets/ui/exclaim.png` (상시 마운트, visibility 토글)
- **BGM 규약:** `public/audio/intro_music.mp3`(인트로), `public/audio/stage{1..5}_music.mp3`(스테이지별, 6곡 전부 존재). **폴백 없음** — 파일이 없으면 무음 + 콘솔 경고 1회 (`lib/bgm.ts`). BGM 매니저는 싱글톤: 재생 곡은 항상 1개, 전환 시 이전 트랙은 **트랙별 페이드 타이머**로 페이드아웃 후 dispose(pause+src 해제), 연속 전환은 token 레이스 가드.
- 픽셀아트 이미지에는 `image-rendering: pixelated` 적용 (`.pixelated` 클래스).

### 물고기 이미지 스캔 결과 (`npm run scan:fish`가 자동 갱신 — 직접 수정하지 말 것)

<!-- fish-scan:start -->
- [x] 물고기 이미지 65종 전부 존재 (스캔: 2026-07-17)
<!-- fish-scan:end -->

## 앵커 보정 모드 (개발 전용)

`http://localhost:3000/?calibrate=1` — 대상(포즈 idle/bite/catch + 탈것 ride1~5)을 480px 중앙 고정 렌더.
**조정 필드 선택(낚싯대 끝 / 중심·바닥 / 머리 위) 후 드래그**로 위치 지정, 좌우 반전 토글로 미러링 확인. "클립보드 복사" 스니펫을 `components/Fisher.tsx`의 `FISHER_ANCHORS` / `RIDE_ANCHORS`에 붙여넣으면 된다. 반전 시 앵커는 flip 컨테이너(반전축=centerX) 안에 있어 자동 미러된다.

## 게임 흐름 (components/GameApp.tsx)

`인트로(first) → 꿈 말풍선 클릭 → Game → 세션 8마리 → "꿈에서 깨기" → 오늘의 수확 → 인트로(wake, 아침) → 모니터 클릭 → 재코딩 사이클(에러≤2 → 기절 → 꿈 말풍선) → Game …`

- **세션 복원:** 꿈속에서 새로고침하면 인트로를 건너뛰고 그 스테이지 낚시터로 바로 복원 (`loadingFishing.session.v1` — inDream/stage/catches). 수확 목록도 복원. 꿈에서 깨면 세션 클리어.
- **인트로 타이틀:** 중앙 상단 "로딩 낚시터" 대형 글로우 펄스(`.title-glow`) + 소제목(현재 스테이지 name—subtitle). 재방문(seenIntro)부터는 "모니터를 클릭하면 다시 시작됩니다" 안내를 아주 작게.
- **에러 연출 횟수:** `data/growth.ts`의 `burstsFor(tier, firstVisit)` — 최초 인트로 최대 3회, 재방문(재코딩 사이클) 최대 2회.
- **재코딩 사이클(wake):** 모니터 클릭 → errors→angry(≤2회)→sleep(기절)→dream 말풍선 → 클릭 진입. 건너뛰기 버튼 유지(누르면 바로 말풍선).
- **모니터 hover(아침):** 외곽 펄스 글로우(`.monitor-glow`) + 하이라이트 + 툴팁.
- **게임 초기화:** 인트로 좌하단 은은한 버튼 → 경고 팝업([취소]/[초기화]) → `resetAll()`로 loadingFishing.* 전체 삭제 후 리로드.
- **전설 방 전시:** 수집한 전설이 방에 걸린다 — 전시 앵커는 `RoomLayout.exhibits` 5개(index = 스테이지-1, ROOM_BASE/ROOM_TIER5 별도, 실화면 보며 조정 여지). 픽셀풍 어항 액자는 코드 드로잉, hover 시 어종명 툴팁. **새 전설을 낚고 방에 복귀한 첫 순간**에만 전시물 금빛 펄스(`.anim-exhibit-glow`) + "방에 전시했다!" 토스트 — `flags.unseenLegends`로 1회 보장(표시 후 즉시 클리어).
- **개발자 단계 전환 연출:** 방 복귀(wake) 시 devPose 단계(typing→normal→happy)가 바뀐 순간에만 개발자 주변 반짝 + 픽셀 토스트(`POSE_TOAST` — "다크서클이 옅어졌다…" 등). `flags.lastDevPose`로 중복 발화 방지("" = 미기록이면 무연출 저장만 — 초기화 직후 오발 방지).
- **튜토리얼:** 꿈 첫 진입 시 카드 3장 (flags.seenTutorial).
- **성장 시스템 (data/growth.ts):** 방 tier N = (스테이지 N 해금) AND (꿈 방문 ≥ N), 즉 `min(unlocked, dreamVisits)` — 한 꿈에서 여러 개 해금해도 방은 복귀당 1단계씩만 오른다. dreamVisits는 꿈 진입 시 +1 (`stage.v1`에 저장, 구 저장본은 unlocked로 백필). 개발자 포즈 tier1~2=typing/3~4=normal/5=happy. 방 tier는 1~5 클램프, 로드 실패 시 tier1 → 단색 폴백.

## 게임 메커니즘 (components/Game.tsx)

- 실커서는 게임/인트로 전역에서 숨기거나 픽셀 화살표로 대체: 기본은 **낚시꾼(z-[100], 모든 모달 위)이 커서**, `[data-ui]` 요소 위에서는 낚시꾼 페이드아웃 + 커스텀 화살표. UI hover 동안 목표 좌표 갱신·자동 캐스팅·입질 타이머 전부 정지(캐스팅된 줄/바늘은 유지). 모든 버튼 클릭에 퐁당음+버블 (`components/ClickFx.tsx`).
- 낚시꾼은 마우스를 lerp로 따라 자유 이동. **수면 밴드 근처 ~0.9초 정지 시 자동 캐스팅**. 바늘에서 x 147px / y 110px 이상 멀어지면 줄 걷기.
- 좌우 반전: 캐스팅 시 더 넓은 물 쪽 + 히스테리시스(화면폭 12%), 반전축=몸통 중심 앵커(탑승 중엔 탈것 앵커). 탈것도 함께 반전.
- 입질: 5~15초 → 느낌표+줄 흔들림, **2.5초 내 클릭** 성공 (놓쳐도 무페널티).
- 성공: 물고기(카드 1:1 이미지) 튀어오름 → 카드 팝업 → 도감 등록 → 1.5초 후 재캐스팅.
- **꿈에서 깨기:** 세션 8마리 (전량 수집 스테이지의 반복 낚기도 카운트 — 반복은 도감 미등록).
- 스테이지 해금: 카드 8종 수집 시 다음 스테이지 (상한 = STAGES.length). 클리어 시 **탈것 확정 획득 연출** → (해금 축하 | 스테이지5면 티저).
- **오늘의 수확:** 물고기 이미지 + hover 시 카드 summary 픽셀 툴팁(`.tooltip-pixel`).

## 도감 — 책 (components/DexBook.tsx)

펼쳐진 양면 책, 책갈피 탭(꿀팁/주의/**선착장**), 페이지당 카드 4장, 3D 플립 + 종이 넘김 효과음. 미수집은 실루엣+???. **선착장**: 보유 탈것 표시(미보유 실루엣+획득 조건), 클릭으로 탑승/하차 → 낚시꾼 즉시 교체. `/dex` 페이지도 동일 컴포넌트.

## localStorage 키 (버전 포함, 접두어 loadingFishing.)

- `loadingFishing.dex.v1` — `Record<cardId, { count, firstCaughtAt }>`
- `loadingFishing.stage.v1` — `{ current, unlocked, dreamVisits }`
- `loadingFishing.settings.v1` — `{ bgmVolume, sfxVolume, sensitivity }` (인트로·게임 공유)
- `loadingFishing.rides.v1` — `{ owned: StageId[], riding: StageId | null }`
- `loadingFishing.session.v1` — `{ inDream, stage, catches: cardId[] }` (새로고침 복원)
- `loadingFishing.flags.v1` — `{ seenIntro, seenTutorial, unseenLegends: cardId[], lastDevPose }`
- 구 `awaitFishing.*` 키는 최초 로드 시 자동 마이그레이션 (`lib/storage.ts`). `resetAll()`이 전체 삭제.

## 아키텍처

```
app/
  layout.tsx         → 메타데이터 (로딩 낚시터)
  page.tsx           → / GameApp (인트로 ⇄ 게임 ⇄ 보정, 세션 복원 라우팅)
  dex/page.tsx       → /dex 도감 책 전체 페이지
  globals.css        → Tailwind + 커서/연출 keyframes + .tooltip-pixel/.monitor-glow/.title-glow/.anim-ride-*
components/
  GameApp.tsx        최상위 흐름 (부팅 시 session.inDream이면 게임으로 직행) + ClickFx
  Intro.tsx          인트로 시네마틱/아침 방/재코딩 사이클/타이틀/게임 초기화 (ROOM_BASE/ROOM_TIER5)
  Game.tsx           'use client' — 게임 오케스트레이터 (rAF, 상태머신, 세션 저장/복원, 탈것/티저)
  Scene.tsx          통짜 배경 + 수면 일렁임 + 굴뚝 연기 + 갈대 살랑임 (스테이지1)
  Fisher.tsx         낚시꾼/탈것 (FISHER_ANCHORS·RIDE_ANCHORS·RIDE_INFO, 3포즈 상시 마운트)
  Calibrate.tsx      ?calibrate=1 앵커 보정 모드 (포즈+탈것, 필드별 드래그)
  ClickFx.tsx        전역 버튼 퐁당음 + 버블 파티클
  Tutorial.tsx       첫 진입 튜토리얼 3장
  DexBook.tsx        도감 책 (플립, 책갈피, 선착장)
  CardPopup.tsx      낚은 카드 팝업 (카드 1:1 물고기 이미지)
  PixelImage.tsx     이미지 로드 폴백
  SettingsPanel.tsx  ⚙️ 설정 (BGM/효과음/감도) — 인트로·게임 공용
  StageDock.tsx      스테이지 진행도(8칸) + 이동 (5스테이지)
lib/
  config.ts          DEV_DRAW_MODE
  sound.ts           효과음 합성 / bgm.ts BGM 싱글톤(트랙별 페이드+dispose+token) / storage.ts 저장·마이그레이션·resetAll
  gacha.ts           카드 추첨 (개발: 순차 소진→반복 / 랜덤 모드 보존)
data/
  cards.ts           카드 60종 + fishSrc(card)/cardById
  stages.ts          스테이지 5개 메타 (scene 수면 밴드), UNLOCK_COUNT, WAKE_CATCH_COUNT
  growth.ts          성장 테이블 (min(unlocked, dreamVisits) 게이팅) + burstsFor 상한
types/index.ts       Card, StageMeta, RidesState, SessionState, StageState(dreamVisits) …
scripts/
  remove-magenta.ps1      마젠타 크로마키 (파일/폴더 일괄)
  remove-checkerboard.ps1 체커보드 제거 (구 에셋용)
  dev-logged.ps1          dev 서버 로그 파일 실행 (버그 조사용)
  scan-fish.mjs           물고기 이미지 누락 스캔 → CLAUDE.md 자동 갱신 (npm run scan:fish)
```

## 반응형

데스크톱 우선 (마우스 전제), 최소 1024px 기준으로만 정돈.

## TODO

- [ ] 스테이지2·3: scene.png 수면 밴드 실측(현재 임시값 0.55/0.86), 배경 생동감(2: 나룻배 들썩임, 3: 눈/오로라).
- [ ] 콘텐츠 검수 끝나면 `DEV_DRAW_MODE = false`로 랜덤 추첨 복귀 (`lib/config.ts`).
- [ ] RIDE_ANCHORS는 실측 초기값 — 최종 미세조정은 유저가 보정 모드(?calibrate=1)로.
- [ ] tier5 방 ROOM_TIER5 좌표는 이미지 실측 초기값 — 실화면 보며 미세 조정 여지.
- [ ] 전설 전시 앵커(`RoomLayout.exhibits`)는 추정 초기값 — 실화면 보며 벽/선반 위치에 맞게 조정.
- [ ] ride1 연잎 위 낚싯줄 잔재 일부(줄 끝 조각이 연잎과 겹친 부분)는 본체 보존을 위해 남김 — 거슬리면 에셋 재생성.
- [ ] 스테이지6 콘텐츠 (현재 티저만).
- [ ] (권장) PNG 용량 최적화 (총 ~100MB+): pngquant/리사이즈.
