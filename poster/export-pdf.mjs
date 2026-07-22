// 포스터 HTML → A2 세로(420mm×594mm) 1페이지 PDF.
// 실행: npm run poster:pdf   (또는  node poster/export-pdf.mjs)
// 게임 빌드와 무관한 산출물 — puppeteer는 devDependency.
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import puppeteer from "puppeteer";

const here = dirname(fileURLToPath(import.meta.url));
const htmlPath = join(here, "loading-fishing-poster.html");
const outPath = join(here, "로딩낚시터_포스터_A2.pdf");

const browser = await puppeteer.launch({ headless: "new" });
try {
  const page = await browser.newPage();
  // file:// 로 열어야 img/파일명.png 상대경로 스크린샷이 로드된다.
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "networkidle0" });
  await page.pdf({
    path: outPath,
    width: "420mm",
    height: "594mm",
    printBackground: true,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
    pageRanges: "1", // 내용이 넘쳐도 1페이지로 자른다
  });
  console.log(`PDF 생성 완료 → ${outPath}`);
} finally {
  await browser.close();
}
