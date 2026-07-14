# 단색 마젠타(#FF00FF) 배경 스프라이트를 실제 알파 채널로 변환.
# 사용: 프로젝트 루트에서
#   powershell -File scripts\remove-magenta.ps1                      # 기본 대상(하단 목록) 일괄
#   powershell -File scripts\remove-magenta.ps1 -Target <파일|폴더>   # 개별 파일 또는 폴더 일괄
# (원본 덮어씀 — 처리 전 상태는 git 커밋으로 복원)
param([string]$Target = "")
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

if ($Target) {
  if (Test-Path $Target -PathType Container) {
    Get-ChildItem $Target -Filter *.png -File | ForEach-Object { [MagentaKit]::Key($_.FullName) }
  } else {
    [MagentaKit]::Key($Target)
  }
} else {
  # 기본 대상: 마젠타 배경으로 투입되는 스프라이트 전부
  $defaults = @("public\assets\fisher") +
    @("public\assets\intro\dev-typing.png", "public\assets\intro\dev-angry.png",
      "public\assets\intro\dev-sleep.png", "public\assets\intro\dev-happy.png") +
    @("public\assets\stage1\fish") + @("public\assets\items")
  foreach ($t in $defaults) {
    if (Test-Path $t -PathType Container) {
      Get-ChildItem $t -Filter *.png -File | ForEach-Object { [MagentaKit]::Key($_.FullName) }
    } elseif (Test-Path $t) {
      [MagentaKit]::Key($t)
    }
  }
}
