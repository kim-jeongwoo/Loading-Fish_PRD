# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

**로딩 낚시터** (구 "await 낚시터") — AI 코딩 에이전트에게 코드를 맡기고 3~5분을 기다리는 개발자를 위한 힐링 픽셀아트 낚시 웹게임. 개발자가 밤샘 코딩 끝에 잠들어 **꿈속 낚시터**로 들어가는 스토리 프레임: 인트로(개발자의 방) → 꿈속 낚시 → 8마리 후 꿈에서 깨기 → 방 복귀 → 모니터 클릭으로 재진입 루프. 낚이는 것은 **'개발 꿀팁' 카드**와 **'잘못된 개발 습관' 카드**(놓아주되 '주의 어종' 등록), 그리고 5% 확률의 **커스텀 아이템**(비니/안경/목도리).

**현재 개발 체제 (2026-07-14~):** 당분간 **스테이지1만으로 개발/테스트**한다. 스테이지2·3 코드와 데이터는 유지하되(배경 scene.png만 존재) 검증은 스테이지1만 하면 됨. 카드 추첨은 **개발 모드(중복 없이 순차 소진)** — `lib/config.ts`의 `DEV_DRAW_MODE`로 전환.

**절대 규칙:**
- 로그인 · 랭킹 · 경쟁 요소는 **절대 넣지 않는다.**
- DB 없음. 모든 저장은 localStorage.
- Next.js 14 유지. **Next.js 15로 올리지 말 것.** 어떤 라이브러리든 메이저 업그레이드는 임의로 하지 않는다.
- 톤: 위트있고 살짝 시니컬하되 힐링을 해치지 않는 수준.

## 기술 스택

- **Framework:** Next.js 14 (App Router) + TypeScript
- **Styling:** Tailwind CSS 3
- **저장소:** localStorage (도감, 스테이지, 설정, 아이템, 인트로/튜토리얼 플래그)
- **오디오:** 효과음은 Web Audio API 즉석 합성(`lib/sound.ts` — 첨벙/퐁당/페이지 넘김/타건 등), BGM은 mp3 (없으면 공유 파일 폴백 → 무음)

## 개발 명령어

```bash
npm run dev       # http://localhost:3000
npm run build     # 타입 포함 프로덕션 빌드 (dev 서버 켠 채로 돌리지 말 것 — .next 충돌)
npm run lint
```

## 에셋 경로 약속 (이 이름 그대로 참조 — 파일이 생기면 자동으로 사용됨)

에셋이 없으면 도형/그라디언트 폴백으로 렌더링된다 (`components/PixelImage.tsx`). 마젠타(#FF00FF) 배경으로 생성된 스프라이트는 `scripts/remove-magenta.ps1`(파일/폴더 일괄)로 실제 알파 변환 후 투입.

- **스테이지 배경 (통짜 확정):** `public/assets/stage{1..3}/scene.png` (2752×1536, 알파 불필요) — 수면 밴드/굴뚝/갈대 좌표는 `data/stages.ts`의 `scene`·`deco` (stage1 실측 완료, 2·3은 임시값). 구 레이어 4장 방식은 제거됨, 이미지는 각 `ver1/`에 백업.
- **낚시꾼 (v2):** `public/assets/fisher/{idle,bite,catch}.png` (2048², 마젠타 크로마키 + 그려진 낚싯줄 후처리 제거본). 106px 렌더. **포즈마다 캐릭터 위치가 달라 앵커(중심/발/낚싯대 끝/머리/아이템)를 상태별 정의** — `components/Fisher.tsx`의 `FISHER_ANCHORS`.
- **인트로 방:** `public/assets/intro/room-tier{1,2}.png` (2752×1536) + 개발자 `dev-{typing,angry,sleep,happy}.png` (2048², 크로마키 처리본). 창문/모니터/개발자 좌표는 `components/Intro.tsx`의 `ROOM` 상수 (tier1 실측).
- **물고기:** `public/assets/stage1/fish/fish{1..6}.png` (2048², 크로마키 처리본) — 카드↔물고기 매핑은 `data/cards.ts` 하단에서 자동 부여 (꿀팁 8종→fish1~4 ×2, 나쁜습관 4종→fish5~6 ×2). 스테이지2·3은 이미지 없음 → 이모지 폴백.
- **커스텀 아이템:** `public/assets/items/{hat,glasses,scarf}.png` (크로마키 처리본) — 착용 오버레이 크기/이름은 `Fisher.tsx`의 `ITEM_BOX` / `DexBook.tsx`의 `ITEM_INFO`.
- **느낌표:** `public/assets/ui/exclaim.png` (머리 위 40px 렌더)
- **BGM:** `public/audio/bgm-stage{1..3}.mp3` — 없으면 `Healing_Melody.mp3` 공유 폴백, 그것도 없으면 무음+경고 1회. 스테이지 전환 크로스페이드/1.5초 페이드인.
- 픽셀아트 이미지에는 `image-rendering: pixelated` 적용 (`.pixelated` 클래스).

## 게임 흐름 (components/GameApp.tsx)

`인트로(first) → 꿈 말풍선 클릭 → Game → 8마리 → "꿈에서 깨기" → 오늘의 수확 → 인트로(wake, 아침) → 모니터 클릭 → Game …`

- **인트로 시네마틱:** 타이핑(흔들림+타건음) → 모니터 에러 팝업+경고 삼각형 → 분노(@#$%&! 말풍선) → 반복(성장 tier의 errorBursts 회, 창문 저녁→밤 전환) → 잠듦 → 꿈 구름(🎣) 클릭. 재방문 시 우하단 "건너뛰기". 첫 진입 여부는 flags.seenIntro.
- **튜토리얼:** 꿈 첫 진입 시 카드 3장, "다시 보지 않기" 저장 (flags.seenTutorial).
- **성장 시스템 (data/growth.ts):** 수집 꿀팁 수 → 방 tier(room-tier1/2)·개발자 포즈(typing/happy)·에러 반복 횟수. 데이터 주도 — 테이블만 수정하면 됨.

## 게임 메커니즘 (components/Game.tsx)

- 실커서는 게임/인트로 전역에서 숨기거나 픽셀 화살표로 대체: 기본은 **낚시꾼(z-[100], 모든 모달 위)이 커서**, `[data-ui]` 요소 위에서는 낚시꾼 페이드아웃 + 커스텀 화살표(`.cursor-pixel-arrow`, data URI). 모든 버튼 클릭에 퐁당음+버블 파티클 (`components/ClickFx.tsx`, 전역 1회 렌더).
- 낚시꾼은 마우스를 lerp로 따라 화면 어디든 자유 이동. **수면 밴드(scene 실측) 근처에서 ~0.9초 멈추면 자동 캐스팅** — 바늘(SVG 픽셀풍, 웜톤 갈색 줄 2.5px)을 앞쪽 물 위에 던진다. 수면에서 멀어지면 줄 걷기.
- 좌우 반전: 캐스팅 시 더 넓은 물 쪽 + 히스테리시스(화면폭 12%), 반전축=몸통 중심 앵커. 착용 아이템도 함께 반전.
- 입질: 5~15초 → 느낌표+바늘/줄 흔들림, **2.5초 내 클릭** 성공 (놓쳐도 무페널티).
- 성공: 물고기(fishId)가 물에서 튀어오르는 연출 → 카드 팝업(물고기 이미지) → 도감 등록 → 닫으면 1.5초 후 재캐스팅. 5% 확률로 카드 대신 아이템("어라, 이건…?").
- 추첨: 개발 모드 = 미수집 순차 소진, 전부 수집 시 안내 토스트. 랜덤 모드(가중치 65:35, 미수집 ×3, rare 0.4)는 gacha.ts에 보존.
- 게임 좌표 상수(수면 여유, 줄 걷기 거리, 바늘 오프셋, 반전 히스테리시스)는 Game.tsx 상단 (낚시꾼 106px 스케일 기준).

## 도감 — 책 (components/DexBook.tsx)

펼쳐진 양면 책(가죽 테두리+종이 질감 CSS), 책갈피 탭(꿀팁/주의/옷장), 페이지당 카드 4장, **3D 플립 연출(perspective+rotateY)** + 종이 넘김 효과음. 미수집은 실루엣(brightness-0)+???. 옷장에서 아이템 착용/해제 → 낚시꾼에 즉시 오버레이. `/dex` 페이지도 동일 컴포넌트.

## localStorage 키 (버전 포함, 접두어 loadingFishing.)

- `loadingFishing.dex.v1` — `Record<cardId, { count, firstCaughtAt }>`
- `loadingFishing.stage.v1` — `{ current, unlocked }`
- `loadingFishing.settings.v1` — `{ bgmVolume, sfxVolume, sensitivity }`
- `loadingFishing.items.v1` — `{ owned: ItemId[], worn: ItemId[] }`
- `loadingFishing.flags.v1` — `{ seenIntro, seenTutorial }`
- 구 `awaitFishing.*` 키는 최초 로드 시 자동 마이그레이션 (`lib/storage.ts`).

## 아키텍처

```
app/
  layout.tsx         → 메타데이터 (로딩 낚시터)
  page.tsx           → / GameApp (인트로 ⇄ 게임)
  dex/page.tsx       → /dex 도감 책 전체 페이지
  globals.css        → Tailwind + 커서/연출 keyframes
components/
  GameApp.tsx        최상위 흐름 (인트로/게임 전환) + ClickFx
  Intro.tsx          인트로 시네마틱/아침 방 (ROOM 좌표 상수, 성장 반영)
  Game.tsx           'use client' — 게임 오케스트레이터 (rAF, 상태머신, 세션/수확)
  Scene.tsx          통짜 배경 + 수면 일렁임 + 굴뚝 연기 + 갈대 살랑임
  Fisher.tsx         낚시꾼 (상태별 FISHER_ANCHORS, 착용 아이템 오버레이)
  ClickFx.tsx        전역 버튼 퐁당음 + 버블 파티클
  Tutorial.tsx       첫 진입 튜토리얼 3장
  DexBook.tsx        도감 책 (플립, 책갈피, 옷장, ITEM_INFO)
  CardPopup.tsx      낚은 카드 팝업 (물고기 이미지)
  PixelImage.tsx     이미지 로드 폴백
  SettingsPanel.tsx  ⚙️ 설정 (BGM/효과음/감도)
  StageDock.tsx      스테이지 진행도(8칸) + 이동
lib/
  config.ts          DEV_DRAW_MODE, ITEM_RATE
  sound.ts           효과음 합성 / bgm.ts BGM 매니저 / storage.ts 저장+마이그레이션
  gacha.ts           카드(개발/랜덤 모드)·아이템 추첨
data/
  cards.ts           카드 36종 + fishId 자동 부여
  stages.ts          스테이지 메타 (scene 수면 밴드, deco 좌표), WAKE_CATCH_COUNT
  growth.ts          성장 마일스톤 테이블
types/index.ts       Card, StageMeta, ItemsState, Flags, Phase …
scripts/
  remove-magenta.ps1      마젠타 크로마키 (파일/폴더 일괄)
  remove-checkerboard.ps1 체커보드 제거 (구 에셋용)
```

## 반응형

데스크톱 우선 (마우스 전제), 최소 1024px 기준으로만 정돈.

## TODO

- [ ] 스테이지2·3: scene.png 수면 밴드 실측, 배경 생동감(2: 나룻배 들썩임, 3: 눈/오로라), 물고기 이미지(fish1~6) — 스테이지1 집중 체제 종료 후.
- [ ] 스테이지 전용 BGM: `bgm-stage{1,2,3}.mp3` (현재 Healing_Melody.mp3 공유 폴백).
- [ ] 콘텐츠 검수 끝나면 `DEV_DRAW_MODE = false`로 랜덤 추첨 복귀 (`lib/config.ts`).
- [ ] 아이템 착용 앵커(FISHER_ANCHORS의 hat/glasses/scarf)는 눈대중 초기값 — 실제 화면 보며 미세 조정 필요.
- [ ] 인트로 ROOM 좌표는 room-tier1 실측 — tier2 구도가 다르면 tier별 상수 분리.
- [ ] (권장) PNG 용량 최적화 (총 ~100MB+): pngquant/리사이즈.
- [ ] 낚시꾼 스프라이트의 릴~낚싯대 중간을 따라가는 줄 잔재는 영역 밖이라 남아 있음 (106px 렌더에선 안 보임) — 신경 쓰이면 재생성.
