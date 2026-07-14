# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

**로딩 낚시터** (구 "await 낚시터") — AI 코딩 에이전트에게 코드를 맡기고 3~5분을 기다리는 개발자를 위한 힐링 픽셀아트 낚시 웹게임. 개발자가 밤샘 코딩 끝에 잠들어 **꿈속 낚시터**로 들어가는 스토리 프레임: 인트로(개발자의 방) → 꿈속 낚시 → 8마리 후 꿈에서 깨기 → 방 복귀 → 모니터 클릭으로 재진입 루프. 낚이는 것은 **'개발 꿀팁' 카드**와 **'잘못된 개발 습관' 카드**(놓아주되 '주의 어종' 등록), 그리고 5% 확률의 **커스텀 아이템**(비니/안경/목도리).

**스테이지 5개 체계 (2026-07-14~):** 1 숲속 호숫가(로그/디버깅) → 2 노을 갈대 습지(AI에게 지시하는 법) → 3 밤 설원 빙호(개발 습관/협업) → 4 용암 낚시터(성능·보안·테스트) → 5 구름 위 초승달 낚시터(설계·AI 에이전트 심화). 카드 총 60종(스테이지당 꿀팁 8+나쁜습관 4). 해금은 직전 스테이지 카드 8종 수집. 카드 추첨은 **개발 모드(중복 없이 순차 소진)** — `lib/config.ts`의 `DEV_DRAW_MODE`로 전환.

**절대 규칙:**
- 로그인 · 랭킹 · 경쟁 요소는 **절대 넣지 않는다.**
- DB 없음. 모든 저장은 localStorage.
- Next.js 14 유지. **Next.js 15로 올리지 말 것.** 어떤 라이브러리든 메이저 업그레이드는 임의로 하지 않는다.
- 톤: 위트있고 살짝 시니컬하되 힐링을 해치지 않는 수준. 카드 summary는 "위트있는 격언" 톤.
- **dev 서버 실행 중 `npm run build` 금지** — .next 충돌로 청크 500/하이드레이션 사망.

## 기술 스택

- **Framework:** Next.js 14 (App Router) + TypeScript
- **Styling:** Tailwind CSS 3
- **저장소:** localStorage (도감, 스테이지, 설정, 아이템, 인트로/튜토리얼 플래그)
- **오디오:** 효과음은 Web Audio API 즉석 합성(`lib/sound.ts`), BGM은 mp3 (아래 규약)

## 개발 명령어

```bash
npm run dev       # http://localhost:3000
npm run build     # 타입 포함 프로덕션 빌드 (dev 서버 켠 채로 돌리지 말 것)
npm run lint
powershell -File scripts\dev-logged.ps1   # dev 서버를 dev-server.log와 함께 실행 (장시간 크래시 조사용)
```

dev 서버 안정화: `next.config.mjs`에서 webpack 워처가 `public/**`(대용량 PNG ~100MB+)을 감시하지 않게 제외했다 — Windows 장시간 구동 크래시 완화.

## 에셋 경로 약속 (이 이름 그대로 참조 — 파일이 생기면 자동으로 사용됨)

에셋이 없으면 도형/그라디언트 폴백으로 렌더링된다 (`components/PixelImage.tsx`). 마젠타(#FF00FF) 배경으로 생성된 스프라이트는 `scripts/remove-magenta.ps1`(파일/폴더 일괄)로 실제 알파 변환 후 투입.

- **스테이지 배경 (통짜 확정):** `public/assets/stage{1..5}/scene.png` (2752×1536) — 수면 밴드는 `data/stages.ts`의 `scene.waterTop/Bottom` (1·4·5 실측 완료, 2·3은 임시값). deco(굴뚝/갈대)는 스테이지1만.
- **낚시꾼:** `public/assets/fisher/{idle,bite,catch}.png` (2048², 크로마키+그려진 낚싯줄 제거본). 106px 렌더. **포즈마다 캐릭터 위치가 달라 앵커를 상태별 정의** — `components/Fisher.tsx`의 `FISHER_ANCHORS`. 세 포즈 `<img>`는 **항상 마운트 + visibility 토글** (전환 프레임 폴백 번쩍임 방지 — 이 구조를 깨지 말 것).
- **인트로 방:** `public/assets/intro/room-tier{1..5}.png` (2752×1536, 캐릭터 없는 배경) + 개발자 오버레이 `dev-{typing,normal,angry,sleep,happy}.png` (2048², 크로마키 처리본). tier1~4는 같은 구도(`ROOM_BASE`), **tier5는 구도가 달라 `ROOM_TIER5` 별도** — `components/Intro.tsx`. dev는 기본 오른쪽(모니터)을 보고 **sleep만 원본이 왼쪽이라 scaleX(-1) 반전** (`DEV_FLIP`).
- **물고기:** `public/assets/stage{n}/fish/fish{1..6}.png` — 카드↔물고기 매핑은 `data/cards.ts` 하단 자동 부여 (꿀팁 8종→fish1~4 ×2, 나쁜습관 4종→fish5~6 ×2). **스테이지1만 이미지 존재**, 2~5는 이모지 폴백.
- **커스텀 아이템:** `public/assets/items/{hat,glasses,scarf}.png` — 착용 앵커는 `FISHER_ANCHORS`의 hat/glasses/scarf `{x, y, scale}`. 미세조정은 아래 보정 모드로.
- **느낌표:** `public/assets/ui/exclaim.png` (상시 마운트, visibility 토글)
- **BGM 규약:** `public/audio/intro_music.mp3`(인트로), `public/audio/stage{1..5}_music.mp3`(스테이지별). **폴백 없음** — 파일이 없으면 무음 + 콘솔 경고 1회 (`lib/bgm.ts`). 현재 intro·stage1~3만 존재, stage4·5는 유저가 추가 예정.
- 픽셀아트 이미지에는 `image-rendering: pixelated` 적용 (`.pixelated` 클래스).

## 앵커 보정 모드 (개발 전용)

`http://localhost:3000/?calibrate=1` — 낚시꾼을 480px로 중앙 고정 렌더.
포즈(idle/bite/catch) 전환 버튼, 아이템 선택(클릭=조정 대상+착용, 더블클릭=착용 토글), **드래그=위치, 휠=크기**, 좌우 반전 토글로 미러링 확인. "클립보드 복사"가 만드는 스니펫의 `hat/glasses/scarf` 값을 `components/Fisher.tsx`의 `FISHER_ANCHORS` 해당 포즈에 붙여넣으면 된다. 반전 시 앵커는 flip 컨테이너(반전축=centerX) 안에 있어 자동 미러된다.

## 게임 흐름 (components/GameApp.tsx)

`인트로(first) → 꿈 말풍선 클릭 → Game → 8마리 → "꿈에서 깨기" → 오늘의 수확 → 인트로(wake, 아침) → 모니터 클릭 → Game …`

- **인트로 시네마틱:** 타이핑 → 에러 팝업+경고 → 분노 → 반복(횟수는 아래) → 잠듦 → 꿈 구름(🎣) 클릭. 재방문 시 우하단 "건너뛰기". 인트로에도 ⚙️ 설정 버튼(게임과 같은 localStorage 설정 공유, 볼륨 즉시 반영). 인트로 BGM은 intro_music (첫 포인터 제스처 후 시작 — 자동재생 정책).
- **에러 연출 횟수:** `data/growth.ts`의 `burstsFor(tier, firstVisit)` — 성장 테이블값에 상한 적용: 최초 인트로(seenIntro=false) 최대 3회, 이후 재방문 최대 2회.
- **모니터 hover(아침):** 외곽 펄스 글로우(`.monitor-glow`) + 하이라이트 + "다시 코딩하러…" 툴팁.
- **튜토리얼:** 꿈 첫 진입 시 카드 3장 (flags.seenTutorial).
- **성장 시스템 (data/growth.ts):** **해금된 최고 스테이지** 기준 5단계 — 방 tier = 해금 스테이지 N, 개발자 포즈 tier1~2=typing(지침)/3~4=normal(보통)/5=happy(행복). 데이터 주도 — 테이블만 수정하면 됨. 방 tier는 보유 에셋 범위(1~5)로 클램프, 로드 실패 시 tier1 → 단색 폴백.

## 게임 메커니즘 (components/Game.tsx)

- 실커서는 게임/인트로 전역에서 숨기거나 픽셀 화살표로 대체: 기본은 **낚시꾼(z-[100], 모든 모달 위)이 커서**, `[data-ui]` 요소 위에서는 낚시꾼 페이드아웃 + 커스텀 화살표. UI hover 동안 목표 좌표 갱신·자동 캐스팅·입질 타이머 전부 정지(캐스팅된 줄/바늘은 유지). 모든 버튼 클릭에 퐁당음+버블 (`components/ClickFx.tsx`).
- 낚시꾼은 마우스를 lerp로 따라 자유 이동. **수면 밴드 근처 ~0.9초 정지 시 자동 캐스팅** — 바늘(SVG 픽셀풍)을 앞쪽 물 위에 던진다. 바늘에서 x 147px / y 110px 이상 멀어지면 줄 걷기 (기존 160/120의 0.92배).
- 좌우 반전: 캐스팅 시 더 넓은 물 쪽 + 히스테리시스(화면폭 12%), 반전축=몸통 중심 앵커. 착용 아이템 함께 반전.
- 입질: 5~15초 → 느낌표+줄 흔들림, **2.5초 내 클릭** 성공 (놓쳐도 무페널티).
- 성공: 물고기 튀어오름 → 카드 팝업 → 도감 등록 → 1.5초 후 재캐스팅. 5% 확률로 아이템.
- 스테이지 해금: 현재 스테이지 카드 8종 수집 시 다음 스테이지 (상한 = STAGES.length, 하드코딩 금지).
- **오늘의 수확:** 각 항목 hover 시 카드 summary가 픽셀 툴팁(`.tooltip-pixel`)으로 뜬다.

## 도감 — 책 (components/DexBook.tsx)

펼쳐진 양면 책, 책갈피 탭(꿀팁/주의/옷장), 페이지당 카드 4장, 3D 플립 + 종이 넘김 효과음. 미수집은 실루엣+???. 옷장에서 착용/해제 → 낚시꾼 즉시 오버레이. `/dex` 페이지도 동일 컴포넌트.

## localStorage 키 (버전 포함, 접두어 loadingFishing.)

- `loadingFishing.dex.v1` — `Record<cardId, { count, firstCaughtAt }>`
- `loadingFishing.stage.v1` — `{ current, unlocked }`
- `loadingFishing.settings.v1` — `{ bgmVolume, sfxVolume, sensitivity }` (인트로·게임 공유)
- `loadingFishing.items.v1` — `{ owned: ItemId[], worn: ItemId[] }`
- `loadingFishing.flags.v1` — `{ seenIntro, seenTutorial }`
- 구 `awaitFishing.*` 키는 최초 로드 시 자동 마이그레이션 (`lib/storage.ts`).

## 아키텍처

```
app/
  layout.tsx         → 메타데이터 (로딩 낚시터)
  page.tsx           → / GameApp (인트로 ⇄ 게임, ?calibrate=1 → 보정 모드)
  dex/page.tsx       → /dex 도감 책 전체 페이지
  globals.css        → Tailwind + 커서/연출 keyframes + .tooltip-pixel/.monitor-glow
components/
  GameApp.tsx        최상위 흐름 (인트로/게임/보정 전환) + ClickFx
  Intro.tsx          인트로 시네마틱/아침 방 (ROOM_BASE/ROOM_TIER5, 성장 반영, 설정/BGM)
  Game.tsx           'use client' — 게임 오케스트레이터 (rAF, 상태머신, 세션/수확)
  Scene.tsx          통짜 배경 + 수면 일렁임 + 굴뚝 연기 + 갈대 살랑임 (스테이지1)
  Fisher.tsx         낚시꾼 (FISHER_ANCHORS {x,y,scale}, 3포즈 상시 마운트, 아이템 오버레이)
  Calibrate.tsx      ?calibrate=1 앵커 보정 모드
  ClickFx.tsx        전역 버튼 퐁당음 + 버블 파티클
  Tutorial.tsx       첫 진입 튜토리얼 3장
  DexBook.tsx        도감 책 (플립, 책갈피, 옷장, ITEM_INFO)
  CardPopup.tsx      낚은 카드 팝업 (물고기 이미지)
  PixelImage.tsx     이미지 로드 폴백
  SettingsPanel.tsx  ⚙️ 설정 (BGM/효과음/감도) — 인트로·게임 공용
  StageDock.tsx      스테이지 진행도(8칸) + 이동 (5스테이지)
lib/
  config.ts          DEV_DRAW_MODE, ITEM_RATE
  sound.ts           효과음 합성 / bgm.ts BGM 매니저(intro/stageN 규약) / storage.ts 저장+마이그레이션
  gacha.ts           카드(개발/랜덤 모드)·아이템 추첨
data/
  cards.ts           카드 60종 + fishId 자동 부여
  stages.ts          스테이지 5개 메타 (scene 수면 밴드), UNLOCK_COUNT, WAKE_CATCH_COUNT
  growth.ts          성장 5단계 테이블 (해금 스테이지 기준) + burstsFor 상한
types/index.ts       Card, StageMeta(StageId 1~5), ItemsState, Flags, Phase …
scripts/
  remove-magenta.ps1      마젠타 크로마키 (파일/폴더 일괄)
  remove-checkerboard.ps1 체커보드 제거 (구 에셋용)
  dev-logged.ps1          dev 서버 로그 파일 실행 (버그 조사용)
```

## 반응형

데스크톱 우선 (마우스 전제), 최소 1024px 기준으로만 정돈.

## TODO

- [ ] 스테이지2·3: scene.png 수면 밴드 실측(현재 임시값 0.55/0.86), 배경 생동감(2: 나룻배 들썩임, 3: 눈/오로라).
- [ ] 스테이지2~5 물고기 이미지(fish1~6): 현재 스테이지1만 존재, 나머지는 이모지 폴백.
- [ ] BGM: stage4_music.mp3, stage5_music.mp3 (유저 추가 예정 — 없으면 무음+경고).
- [ ] 콘텐츠 검수 끝나면 `DEV_DRAW_MODE = false`로 랜덤 추첨 복귀 (`lib/config.ts`).
- [ ] 아이템 착용 앵커(FISHER_ANCHORS의 hat/glasses/scarf)는 초기값 — 최종 미세조정은 유저가 보정 모드(?calibrate=1)로.
- [ ] tier5 방 ROOM_TIER5 좌표는 이미지 실측 초기값 — 실화면 보며 미세 조정 여지.
- [ ] (권장) PNG 용량 최적화 (총 ~100MB+): pngquant/리사이즈.
