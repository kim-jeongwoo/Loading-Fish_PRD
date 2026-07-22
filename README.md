# 🎣 로딩 낚시터 (Loading Fishing)

> AI가 코드를 짓는 3~5분, 개발자는 꿈속 낚시터로.

**로딩 낚시터**는 AI 코딩 에이전트에게 작업을 맡기고 기다리는 개발자를 위한 **힐링 픽셀아트 낚시 웹게임**입니다. 밤샘 코딩 끝에 잠든 개발자가 꿈속 낚시터에서 물고기 대신 **'개발 꿀팁' 카드**를 낚아 올립니다 — 기다림의 시간을 작은 배움과 휴식으로 바꾸는 게임입니다.

**▶ 플레이:** https://fishing.vocal-fit.com (또는 https://loading-fishing.pages.dev)

![밤 설원 빙호 낚시터](docs/screenshots/hero.png)

## 게임 소개

- **누구를 위한 게임인가:** AI 도구(Claude Code, Copilot 등)를 쓰며 생성 대기 시간이 생기는 개발자, 특히 학생·주니어 개발자.
- **한 판의 흐름:** 개발자의 방(인트로 스토리) → 코딩하다 에러 폭발 → 책상에서 기절 → **꿈속 낚시터** → 8마리 낚으면 "꿈에서 깨기" → 방으로 복귀(방이 조금씩 좋아진다) → 모니터를 클릭해 다시 코딩 → 다시 꿈으로.
- 낚이는 것은 **개발 꿀팁 카드**(도감 등록)와 **잘못된 개발 습관 카드**(놓아주며 '주의 어종'으로 기록), 그리고 낮은 확률의 **전설 어종**.

## 핵심 기능

| 기능 | 설명 |
|---|---|
| 🛏 인트로 스토리 | 타이핑→에러→분노→기절→꿈 진입의 시네마틱. 재방문 시 짧은 재코딩 사이클 |
| 🗺 5개 스테이지 | 숲속 호숫가(디버깅) → 노을 습지(AI에게 지시하는 법) → 밤 빙호(습관/협업) → 용암(성능·보안·테스트) → 구름 위 초승달(설계·AI 심화) |
| 🎣 낚시 | 낚시꾼이 커서를 대신해 따라다니고, 물가에 멈추면 자동 캐스팅. 입질(느낌표)이 오면 클릭! |
| 📖 도감 책 | 양면 책 UI + 3D 페이지 플립. 카드 65종(일반 60 + 전설 5), 미수집은 실루엣 |
| 🌟 전설 물고기 | 스테이지당 1종, 낮은 확률 등장. 전용 연출과 함께 도감 금테 등록, **인트로 방에 전시**됨 |
| ⛵ 탈것 | 스테이지 클리어(카드 8종) 보상. 연잎 방석부터 꿈결 구름까지 5종, 선착장에서 탑승 |
| 🌱 개발자 성장 | 진행에 따라 방이 5단계로 업그레이드, 개발자의 표정도 지침→보통→행복으로 |
| 🔊 사운드 | 효과음은 Web Audio 실시간 합성, 스테이지별 BGM |

## 기술 스택

- **Next.js 14** (App Router) + **TypeScript**
- **Tailwind CSS 3**
- 저장: **localStorage** (서버/DB/로그인 없음)
- 오디오: Web Audio API 합성 효과음 + mp3 BGM
- 배포: **Cloudflare Pages** (정적 export)

## 로컬 실행

```bash
npm install
npm run dev        # http://localhost:3000
```

```bash
npm run build      # 프로덕션 빌드 (dev 서버 끄고 실행할 것)
npm run lint
npm run scan:fish  # 물고기 이미지 누락 스캔 (CLAUDE.md 자동 갱신)
```

## 배포

Cloudflare Pages에 정적 export로 배포합니다:

```bash
# PowerShell
$env:CF_PAGES=1; npm run build; npx wrangler pages deploy out --project-name=loading-fishing
```

`CF_PAGES` 환경변수가 있을 때만 `output: "export"`가 켜집니다 (`next.config.mjs`). 배포 전 `out/assets/**/ver1`(구버전 백업)은 제거하고 올립니다.

## 에셋 / BGM 경로 규약

에셋 파일이 없으면 도형/그라디언트 폴백으로 렌더링되고, 파일이 생기면 자동으로 사용됩니다.

```
public/assets/stage{1..5}/scene.png        스테이지 통짜 배경
public/assets/stage{N}/fish/{카드id}.png    물고기 (카드와 1:1, 예: s1-t1.png, s1-legend.png)
public/assets/fisher/{idle,bite,catch}.png  낚시꾼 3포즈
public/assets/fisher/ride{1..5}.png         탈것 (낚시꾼+탈것 통합 스프라이트)
public/assets/intro/room-tier{1..5}.png     인트로 방 (성장 단계별)
public/assets/intro/dev-{typing,normal,angry,sleep,happy}.png  개발자 오버레이
public/audio/intro_music.mp3                인트로 BGM
public/audio/stage{1..5}_music.mp3          스테이지 BGM (없으면 무음 + 콘솔 경고 1회)
```

## 개발용 플래그

| 플래그 | 위치 | 설명 |
|---|---|---|
| `?calibrate=1` | URL | 앵커 보정 모드 — 포즈/탈것 스프라이트의 낚싯대 끝·중심 좌표를 드래그로 측정 |
| `DEV_DRAW_MODE` | `lib/config.ts` | 카드 추첨을 중복 없는 방식으로 (기본 true — 시연/일반 게임 공통) |
| `DEV_SEQUENTIAL_DRAW` | `lib/config.ts` | 중복 없는 추첨 안에서 순서 선택 — false(기본) 랜덤 / true 순차 소진 |
| `LEGEND_RATE` | `lib/config.ts` | 전설 어종 등장 확률 (기본 0.1) |
| `DEV_FORCE_LEGEND` | `lib/config.ts` | 다음 낚기를 강제로 전설로 (연출 검증용, 평소 false) |
| `DATA_VERSION` | `lib/storage.ts` | 저장 데이터 버전 — 올리면 전 사용자 저장이 부팅 시 자동 초기화 |

## 스크린샷

| 인트로 (개발자의 방) | 꿈속 낚시터 | 도감 책 |
|---|---|---|
| ![intro](docs/screenshots/intro.png) | ![fishing](docs/screenshots/fishing.png) | ![dex](docs/screenshots/dex.png) |

---

개발 문서(아키텍처·데이터 모델·시스템 상세)는 [CLAUDE.md](CLAUDE.md)를 참고하세요.
