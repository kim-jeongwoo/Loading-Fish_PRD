// 물고기 이미지 누락 스캔 (개발용) — `npm run scan:fish`
// data/cards.ts의 카드 id를 읽어 public/assets/stage{N}/fish/{id}.png 존재를 확인하고,
// 누락 목록을 CLAUDE.md의 마커 섹션(<!-- fish-scan:start --> ~ <!-- fish-scan:end -->)에 자동 갱신한다.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const cardsSrc = readFileSync(join(root, "data", "cards.ts"), "utf8");
const ids = [...cardsSrc.matchAll(/id:\s*"(s(\d)-(?:[tb]\d|legend))"/g)].map((m) => ({
  id: m[1],
  stage: Number(m[2]),
}));

if (ids.length === 0) {
  console.error("cards.ts에서 카드 id를 찾지 못했습니다.");
  process.exit(1);
}

const missing = ids.filter(
  ({ id, stage }) => !existsSync(join(root, "public", "assets", `stage${stage}`, "fish", `${id}.png`))
);

const now = new Date().toISOString().slice(0, 10);
const body =
  missing.length === 0
    ? `- [x] 물고기 이미지 ${ids.length}종 전부 존재 (스캔: ${now})`
    : [
        `- [ ] 물고기 이미지 누락 ${missing.length}종 (스캔: ${now}) — 있으면 자동 사용됨:`,
        ...missing.map(({ id, stage }) => `  - stage${stage}/fish/${id}.png`),
      ].join("\n");

const START = "<!-- fish-scan:start -->";
const END = "<!-- fish-scan:end -->";
const claudePath = join(root, "CLAUDE.md");
const md = readFileSync(claudePath, "utf8");

if (!md.includes(START) || !md.includes(END)) {
  console.error(`CLAUDE.md에 ${START} / ${END} 마커가 없습니다.`);
  process.exit(1);
}

const next = md.replace(
  new RegExp(`${START}[\\s\\S]*?${END}`),
  `${START}\n${body}\n${END}`
);
writeFileSync(claudePath, next, "utf8");

console.log(`카드 ${ids.length}종 스캔 — 누락 ${missing.length}종. CLAUDE.md 갱신 완료.`);
if (missing.length > 0) missing.forEach(({ id, stage }) => console.log(`  - stage${stage}/fish/${id}.png`));
