# 생성 AI가 "투명 배경" 대신 체커보드 무늬를 픽셀에 구워서 준 PNG를
# 실제 알파 채널로 변환하는 후처리 스크립트.
#
# 사용: 프로젝트 루트에서  powershell -File scripts\remove-checkerboard.ps1
# (원본을 덮어쓰므로 실행 전 git 커밋 권장. 2026-07-14 에셋은 처리 완료 상태 — 커밋 707f706이 원본.)
#
# 원리:
# - FloodKey: 이미지 가장자리에서 시작해 "무채색(채널 편차 <= spread) + 휘도 [minLum, maxLum]"
#   픽셀만 플러드필로 투명화. 캐릭터/사물 안쪽의 흰색은 윤곽선에 갇혀 있어 안전하고,
#   파란기 있는 눈(雪)·노을빛 안개처럼 색조가 있는 콘텐츠는 채도 조건이 보호한다.
#   2차 패스(FloodKey2 상당: 이미 투명한 픽셀을 통과 가능하게)는 밤 스테이지의
#   어두운 체커 칸(휘도 135~165)을 마저 제거할 때 필요 — 여기선 통합 구현.
# - OrangeKey: 느낌표처럼 배경이 무채색이고 콘텐츠가 주황/노랑 계열이면
#   alpha = clamp((R-B-15)*4) 로 알파를 재구성 — 글로우가 자연스러운 반투명으로 남는다.

$cs = @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public static class ChromaKit
{
    // 가장자리 연결 무채색 제거. passTransparent=true면 이미 투명한 픽셀을 경유해 확장(2차 패스용).
    public static string FloodKey(string src, int spread, int minLum, int maxLum, bool passTransparent)
    {
        MemoryStream ms = new MemoryStream(File.ReadAllBytes(src));
        Bitmap bmp = new Bitmap(ms);
        int w = bmp.Width, h = bmp.Height;
        BitmapData data = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        int stride = data.Stride;
        byte[] px = new byte[stride * h];
        Marshal.Copy(data.Scan0, px, 0, px.Length);
        bool[] visited = new bool[w * h];
        Stack<int> stack = new Stack<int>();
        long removed = 0;

        Action<int, int> seed = null;
        seed = delegate(int x, int y)
        {
            if (x < 0 || y < 0 || x >= w || y >= h) return;
            int idx = y * w + x;
            if (visited[idx]) return;
            int o = y * stride + x * 4;
            bool pass;
            if (passTransparent && px[o + 3] == 0) { pass = true; }
            else
            {
                int b = px[o]; int g = px[o + 1]; int r = px[o + 2];
                int mx = Math.Max(r, Math.Max(g, b));
                int mn = Math.Min(r, Math.Min(g, b));
                pass = (mx - mn) <= spread && mx >= minLum && mx <= maxLum;
            }
            if (!pass) return;
            visited[idx] = true;
            if (px[o + 3] != 0) { px[o + 3] = 0; removed++; }
            stack.Push(idx);
        };

        for (int x = 0; x < w; x++) { seed(x, 0); seed(x, h - 1); }
        for (int y = 0; y < h; y++) { seed(0, y); seed(w - 1, y); }
        while (stack.Count > 0)
        {
            int idx = stack.Pop();
            int cx = idx % w, cy = idx / w;
            seed(cx + 1, cy); seed(cx - 1, cy); seed(cx, cy + 1); seed(cx, cy - 1);
        }

        Marshal.Copy(px, 0, data.Scan0, px.Length);
        bmp.UnlockBits(data);
        bmp.Save(src, ImageFormat.Png);
        bmp.Dispose();
        return string.Format("{0}: removed {1:P1}", Path.GetFileName(src), (double)removed / (w * h));
    }

    // 주황/노랑 콘텐츠 전용: R-B 채도로 알파 재구성 (글로우 보존)
    public static string OrangeKey(string src)
    {
        MemoryStream ms = new MemoryStream(File.ReadAllBytes(src));
        Bitmap bmp = new Bitmap(ms);
        int w = bmp.Width, h = bmp.Height;
        BitmapData data = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        int stride = data.Stride;
        byte[] px = new byte[stride * h];
        Marshal.Copy(data.Scan0, px, 0, px.Length);
        for (int y = 0; y < h; y++)
        {
            for (int x = 0; x < w; x++)
            {
                int o = y * stride + x * 4;
                int a = (px[o + 2] - px[o] - 15) * 4;
                if (a < 0) a = 0; if (a > 255) a = 255;
                px[o + 3] = (byte)a;
            }
        }
        Marshal.Copy(px, 0, data.Scan0, px.Length);
        bmp.UnlockBits(data);
        bmp.Save(src, ImageFormat.Png);
        bmp.Dispose();
        return Path.GetFileName(src) + ": alpha rebuilt";
    }
}
'@
Add-Type -TypeDefinition $cs -ReferencedAssemblies System.Drawing

# 1차: 밝은 체커 (낚시꾼은 윤곽이 진해 spread 12까지 안전)
foreach ($f in "idle", "bite", "catch") {
  [ChromaKit]::FloodKey("public\assets\fisher\$f.png", 12, 150, 255, $false)
}
foreach ($s in 1..3) {
  foreach ($l in "sky", "bg", "water", "fg") {
    [ChromaKit]::FloodKey("public\assets\stage$s\$l.png", 10, 165, 255, $false)
  }
}
# 2차: 어두운 체커 (밤 스테이지) — 투명 픽셀 경유 확장, 235 상한으로 구름/눈 하이라이트 보호
foreach ($s in 1..3) {
  foreach ($l in "sky", "bg", "water", "fg") {
    [ChromaKit]::FloodKey("public\assets\stage$s\$l.png", 8, 135, 235, $true)
  }
}
# 느낌표: 채도 기반 알파 재구성
[ChromaKit]::OrangeKey("public\assets\ui\exclaim.png")
