# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

**await 낚시터** — AI 코딩 에이전트에게 코드를 맡기고 3~5분을 기다리는 개발자를 위한 힐링 픽셀아트 낚시 웹게임. 화면 전체가 잔잔한 낚시터이고, 낚이는 것은 물고기가 아니라 **'개발 꿀팁' 카드**와 **'잘못된 개발 습관' 카드**다. 꿀팁은 도감에 수집하고, 나쁜 습관은 해설과 함께 놓아주되 도감에 '주의 어종'으로 등록된다.

**현재 개발 체제 (2026-07-14~):** 당분간 **스테이지1만으로 개발/테스트**한다. 스테이지2·3 코드와 데이터는 유지하되 검증은 스테이지1만 하면 됨.

**절대 규칙:**
- 로그인 · 랭킹 · 경쟁 요소는 **절대 넣지 않는다.**
- DB 없음. 모든 저장은 localStorage.
- Next.js 14 유지. **Next.js 15로 올리지 말 것.** 어떤 라이브러리든 메이저 업그레이드는 임의로 하지 않는다.
- 톤: 위트있고 살짝 시니컬하되 힐링을 해치지 않는 수준.

## 기술 스택

- **Framework:** Next.js 14 (App Router) + TypeScript
- **Styling:** Tailwind CSS 3
- **저장소:** localStorage (도감 수집 상태, 스테이지 해금, 설정값)
- **오디오:** 효과음은 Web Audio API 즉석 합성(`lib/sound.ts`), BGM은 mp3 파일(없으면 무음 + 콘솔 경고 1회)

## 개발 명령어

```bash
npm run dev       # http://localhost:3000
npm run build     # 타입 포함 프로덕션 빌드
npm run lint
```

## 에셋 경로 약속 (이 이름 그대로 참조 — 파일이 생기면 자동으로 사용됨)

에셋 파일이 없으면 단색/도형 플레이스홀더로 렌더링되고, 파일이 생기면 자동으로 이미지가 쓰인다 (`components/PixelImage.tsx`의 onLoad/onError 폴백).

- **배경 레이어:** `public/assets/stage{1..3}/{sky,bg,water,fg}.png` (2752×1536) — 4개 레이어를 z순서로 겹쳐 렌더링. water는 미세한 상하 움직임, sky는 아주 느린 좌우 흐름, 레이어별 패럴랙스(마우스 X에 따라 1~3px). 레이어별 y 오프셋/스케일 보정은 `data/stages.ts`의 `layers`(dy/scale), 틈 사이 바닥색은 `backdrop`으로 조정.
- **낚시꾼 (v2):** `public/assets/fisher/{idle,bite,catch}.png` (2048×2048, 마젠타 #FF00FF 크로마키를 `scripts/remove-magenta.ps1`로 투명화한 버전. 체커보드 처리본 v1은 `public/assets/fisher/ver1/`). 기본 오른쪽을 보는 앉은 포즈. **v2는 포즈마다 캐릭터 위치가 달라서 앵커(중심/발/낚싯대 끝/머리)를 상태별로 정의** — `components/Fisher.tsx`의 `FISHER_ANCHORS`. 스프라이트를 다시 뽑으면 이 값만 실측해 맞추면 된다.
- **통짜 배경 (TEMP 비교용):** `public/assets/stage1/scene.png` (2752×1536, 알파 없음) — 레이어 4장 방식과 비교 중. 설정 패널의 "배경 (임시 비교용)" 토글로 즉시 전환. 판단이 끝나면 토글(코드의 TEMP 주석 블록)과 한쪽 방식을 정리할 것.
- **느낌표:** `public/assets/ui/exclaim.png` (2048×2048, 머리 위 64px로 렌더)
- **BGM:** `public/audio/bgm-stage{1..3}.mp3` — 스테이지 전환 시 크로스페이드. **전용 파일이 없으면 `public/audio/Healing_Melody.mp3`(공유 BGM)로 자동 폴백**, 그것도 없으면 무음 + 콘솔 경고 1회. 전용 파일을 넣으면 코드 수정 없이 자동 전환된다.
- 픽셀아트 이미지에는 `image-rendering: pixelated` 적용 (`.pixelated` 클래스).
- 게임 좌표 상수(수면 여유, 줄 걷기 거리, 찌 오프셋, 반전 히스테리시스)는 `components/Game.tsx` 상단.

## 게임 메커니즘

- 실제 마우스 커서는 게임 영역(모달/설정 위 포함)에서 항상 숨기고, **낚시꾼이 커서를 대신한다**: 마우스를 lerp로 따라 화면 어디든 자유 이동(lerp 계수 = '마우스 감도'), 화면 밖으로만 안 나감. 낚시꾼(+느낌표)은 z-[100]으로 카드 팝업·도감·해금 연출보다도 위에 렌더 (pointer-events: none).
- 캐스팅은 전부 자동: 낚시꾼이 **수면 밴드(스테이지 데이터 waterBand / scene.waterTop~Bottom) 근처**에서 잠시(~0.9초) 멈추면 앞쪽 가장 가까운 물 위에 찌를 던진다(첨벙+파문). 수면에서 멀어지면 줄을 걷는다. 조작은 **마우스 이동**과 **입질 시 클릭** 두 가지뿐.
- 좌우 반전: 스프라이트는 기본 오른쪽을 봄. 캐스팅 시 더 넓은 물 쪽을 선택하되 히스테리시스(화면폭 12%)로 촐랑거림 방지. 찌가 왼쪽이면 scaleX(-1) 반전(반전축 = 몸통 중심 앵커), 낚싯대 끝 좌표도 미러 계산.
- 입질: 캐스팅 후 랜덤 5~15초 대기. 찌 흔들림 + 낚시꾼 머리 위 느낌표 팝 + 첨벙음. **2.5초 안에 클릭하면 성공**, 놓치면 감점 없이 재대기 (힐링 게임 — 페널티 없음).
- 성공: catch 포즈 + 물에서 카드 떠오르는 연출 → 카드 팝업. 꿀팁이면 "도감에 등록!", 나쁜 습관이면 "이건 놓아주자…" + 한 줄 해설 후 '주의 어종'으로 도감 등록. 팝업 닫으면 1.5초 후 자동 재캐스팅.
- 등장 비율: 꿀팁 65 : 나쁜습관 35. 미수집 카드 가중치 ×3, rare는 가중치 0.4.
- 찌를 던진 상태에서 마우스를 멀리 움직이면 줄을 걷고 idle로 복귀.

## 스테이지

1. 숲속 호숫가 (테마: 로그/디버깅 감각)
2. 노을 갈대 습지 (테마: AI에게 지시하는 법)
3. 밤 설원 빙호 (테마: 개발 습관/협업)

각 스테이지 카드 12종(꿀팁 8 + 나쁜습관 4), 총 36종. **해당 스테이지 카드를 8종 수집하면 다음 스테이지 해금** + 축하 연출. 우하단에 진행도(8칸) 표시. 해금된 스테이지 간 자유 이동.

## localStorage 키 (버전 포함)

- `awaitFishing.dex.v1` — 도감: `Record<cardId, { count, firstCaughtAt }>`
- `awaitFishing.stage.v1` — `{ current, unlocked }`
- `awaitFishing.settings.v1` — `{ bgmVolume, sfxVolume, sensitivity }`

## 아키텍처

```
app/
  layout.tsx         → 메타데이터, 전역 스타일
  page.tsx           → / 메인 게임 (Game 렌더)
  dex/page.tsx       → /dex 도감 전체 페이지 (게임 내 모달과 동일 컴포넌트)
  globals.css        → Tailwind + 게임 애니메이션 keyframes
components/
  Game.tsx           'use client' — 게임 오케스트레이터 (rAF 루프, 상태머신, 타이머)
  Scene.tsx          배경 4레이어 + 패럴랙스 + 스테이지별 폴백 그라디언트
  Fisher.tsx         낚시꾼 스프라이트 (idle/bite/catch) + CSS 도형 폴백
  PixelImage.tsx     이미지 로드 성공 전/실패 시 폴백 노드 렌더링
  CardPopup.tsx      낚은 카드 팝업 (꿀팁/나쁜습관 분기 연출)
  DexPanel.tsx       도감 그리드 + 탭(꿀팁/주의 어종) + 상세 모달 + 수집률
  SettingsPanel.tsx  ⚙️ 설정 (BGM/효과음/감도 슬라이더, 즉시 반영)
  StageDock.tsx      스테이지 진행도(8칸) + 스테이지 이동 버튼
lib/
  sound.ts           Web Audio API 효과음 합성 (첨벙·획득·놓아주기·클릭·해금 등)
  bgm.ts             BGM 매니저 (크로스페이드, 파일 없으면 무음+경고 1회)
  storage.ts         localStorage 로드/세이브 (버전 키)
  gacha.ts           카드 추첨 (65:35, 미수집 가중치, rare 확률)
data/
  cards.ts           카드 시드 36종 (id, stage, type, name, emoji, summary, detail, rarity)
  stages.ts          스테이지 메타 (이름, 에셋 경로, 폴백 팔레트)
types/
  index.ts           Card, StageMeta, DexState, Settings, Phase
public/
  assets/…           에셋 대기 폴더 (.gitkeep만 존재, 경로 약속 참조)
  audio/             BGM 대기 폴더
.claude/
  launch.json        Claude Code 브라우저 프리뷰용 dev 서버 설정
```

## 게임 상태머신 (Game.tsx)

`idle → (멈춤 0.9s) → waiting → (5~15s) → bite → (2.5s 내 클릭) → catch → popup → (닫기 후 1.5s) → waiting …`
놓치면 `bite → waiting` 재대기. 위치 갱신/패럴랙스/찌 위치/낚싯줄은 rAF 루프에서 ref 직접 조작(리렌더 없음), 페이즈 전환만 React state.

## 반응형

데스크톱 우선 (마우스 전제), 최소 1024px 기준으로만 정돈.

## TODO — 에셋 상태 (2026-07-14 점검)

이미지 16장 + 공유 BGM 1곡 투입됨. 파일명/경로는 전부 약속과 일치.

- [x] ~~이미지 17장에 알파 채널 없음(체커보드가 픽셀에 구워짐)~~ → **후처리로 해결.** 가장자리 플러드필(무채색 키)로 배경 제거, 느낌표는 R−B 채도 기반 알파 재구성(글로우가 반투명으로 보존됨). 원본(체커보드판)은 git 커밋 707f706에 있음. 에셋을 다시 넣을 일이 생기면 `scripts/remove-checkerboard.ps1`로 같은 후처리를 하면 된다.
- [ ] **TEMP 정리 대기:** 배경 layered/solid 비교가 끝나면 설정 패널 토글·`BgMode`·Scene의 solid 분기 중 한쪽을 정리 (코드에 `TEMP` 주석 표시됨). 낚시꾼 v1 백업(`public/assets/fisher/ver1/`)도 확정 후 삭제.
- [ ] 스테이지2·3: 자유 이동 개편에 맞춘 waterBand 값은 넣어뒀지만 실제 검증은 스테이지1 집중 체제가 끝난 뒤 할 것.
- [ ] 스테이지 전용 BGM 부족: `bgm-stage1.mp3`, `bgm-stage2.mp3`, `bgm-stage3.mp3` — 현재는 `Healing_Melody.mp3`를 전 스테이지 공유 재생(자동 폴백). 전용 파일을 넣으면 즉시 스테이지별 크로스페이드 활성화.
- [ ] (권장) PNG 용량 최적화 — 후처리로 85→68MB로 줄었지만 여전히 무겁다. pngquant/oxipng 압축 또는 렌더 크기(배경 1920 이하, 스프라이트 512²) 리사이즈 고려.
- [ ] (참고) 낚시꾼 스프라이트에 낚싯줄이 그려져 있음(176px 렌더에선 거의 안 보여 SVG 줄과 충돌 없음). 일부 이미지 우하단 생성 AI 워터마크(✦)는 대부분 후처리로 제거됨 — 눈에 띄면 확인.

`layers` 오프셋(stages.ts)은 크로마키 제거 후 알파 밴드 실측값으로 스테이지별 튜닝 완료 (stage1 water +19%, stage2 0%, stage3 +21%).
