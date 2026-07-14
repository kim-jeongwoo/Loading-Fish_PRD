# 단색 마젠타(#FF00FF) 배경 스프라이트를 실제 알파 채널로 변환.
# 사용: 프로젝트 루트에서  powershell -File scripts\remove-magenta.ps1
# (원본 덮어씀 — 처리 전 상태는 git 커밋 3711743, 체커보드 v1은 public/assets/fisher/ver1/)
#
# 원리:
# - 마젠타 정도 m = min(R,B) - G. 순수 마젠타는 m=255, 볼터치 같은 분홍 피부는
#   min(R,B)가 G와 비슷해 m≈0이므로 안전하다.
# - alpha: m >= 96 → 0(배경), m <= 32 → 255(콘텐츠), 사이는 선형 보간(안티앨리어스 경계).
# - 디프린징: 남은 픽셀 중 마젠타 기운(m > 6)이 있으면 R/B에서 m을 빼서
#   경계의 분홍 프린지를 제거한다.

$cs = @'
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public static class MagentaKit
{
    public static string Key(string src)
    {
        MemoryStream ms = new MemoryStream(File.ReadAllBytes(src));
        Bitmap bmp = new Bitmap(ms);
        int w = bmp.Width, h = bmp.Height;
        BitmapData data = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        int stride = data.Stride;
        byte[] px = new byte[stride * h];
        Marshal.Copy(data.Scan0, px, 0, px.Length);
        long removed = 0, defringed = 0;

        for (int y = 0; y < h; y++)
        {
            for (int x = 0; x < w; x++)
            {
                int o = y * stride + x * 4;
                int b = px[o]; int g = px[o + 1]; int r = px[o + 2];
                int m = Math.Min(r, b) - g; // 마젠타 정도

                int a;
                if (m >= 96) { a = 0; removed++; }
                else if (m <= 32) { a = 255; }
                else { a = 255 - (int)((m - 32) * 255.0 / 64.0); }
                px[o + 3] = (byte)a;

                // 디프린징: 남은 픽셀의 분홍 기운 제거 (R/B에서 m만큼 감산)
                if (a > 0 && m > 6)
                {
                    px[o + 2] = (byte)Math.Max(0, r - m);
                    px[o] = (byte)Math.Max(0, b - m);
                    defringed++;
                }
            }
        }

        Marshal.Copy(px, 0, data.Scan0, px.Length);
        bmp.UnlockBits(data);
        bmp.Save(src, ImageFormat.Png);
        bmp.Dispose();
        return string.Format("{0}: bg {1:P1}, defringed {2:N0}px", Path.GetFileName(src), (double)removed / (w * h), defringed);
    }
}
'@
Add-Type -TypeDefinition $cs -ReferencedAssemblies System.Drawing

foreach ($f in "idle", "bite", "catch") {
  [MagentaKit]::Key("public\assets\fisher\$f.png")
}
