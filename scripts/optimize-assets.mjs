// PNG 용량 최적화 (개발용, 1회성) — `node scripts/optimize-assets.mjs`
// - 배경(scene/room): 폭 1920px로 다운스케일 (초과분만)
// - 스프라이트(dev/fisher/ride): 1024², 물고기: 512² (렌더 크기 대비 충분한 여유)
// - sharp PNG 팔레트 양자화(quality 90) — 픽셀아트 화질 손실 거의 없음, 알파 보존
// - ver1/ 백업 폴더는 건드리지 않는다. 원본은 git 이력에 있음.
import { readdirSync, statSync, renameSync, unlinkSync } from "node:fs";
import { dirname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const assets = join(root, "public", "assets");

/** 대상 규칙: [경로 판별, 최대 폭(px)] */
function maxWidthFor(path) {
  if (path.includes(`${sep}ver1${sep}`)) return null; // 백업 제외
  const rel = path.slice(assets.length + 1);
  if (/scene\.png$/.test(rel)) return 1920;
  if (/room-tier\d\.png$/.test(rel)) return 1920;
  if (/intro[\\/]dev-/.test(rel)) return 1024;
  if (/fisher[\\/](idle|bite|catch|ride\d)\.png$/.test(rel)) return 1024;
  if (/[\\/]fish[\\/]s\d-/.test(rel)) return 512;
  if (/ui[\\/]/.test(rel)) return 512;
  return 1024; // 그 외 안전 기본값
}

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) yield* walk(p);
    else if (name.toLowerCase().endsWith(".png")) yield p;
  }
}

let before = 0;
let after = 0;
let count = 0;

for (const file of walk(assets)) {
  const maxW = maxWidthFor(file);
  if (maxW === null) continue;
  const orig = statSync(file).size;
  const tmp = file + ".opt";
  const img = sharp(file);
  const meta = await img.metadata();
  let pipe = img;
  if ((meta.width ?? 0) > maxW) pipe = pipe.resize({ width: maxW });
  await pipe
    .png({ palette: true, quality: 90, compressionLevel: 9, effort: 7 })
    .toFile(tmp);
  const optimized = statSync(tmp).size;
  if (optimized < orig) {
    unlinkSync(file);
    renameSync(tmp, file);
    before += orig;
    after += optimized;
  } else {
    unlinkSync(tmp); // 오히려 커지면 원본 유지
    before += orig;
    after += orig;
  }
  count++;
}

const mb = (b) => (b / 1024 / 1024).toFixed(1);
console.log(`${count}개 처리 — ${mb(before)}MB → ${mb(after)}MB (${(100 - (after / before) * 100).toFixed(0)}% 절감)`);
