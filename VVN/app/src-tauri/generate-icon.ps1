$ErrorActionPreference = "Stop"
$iconDir = Join-Path $PSScriptRoot "icons"
$iconPath = Join-Path $iconDir "icon.ico"
[System.IO.Directory]::CreateDirectory($iconDir) | Out-Null

# Create a standard Windows ICO through GDI+ rather than using a legacy DIB.
Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class VvnIconNative {
    [DllImport("user32.dll")]
    public static extern bool DestroyIcon(IntPtr hIcon);
}
'@

$bitmap = [System.Drawing.Bitmap]::new(64, 64, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$accent = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(91, 192, 235))
$white = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::White)
$font = [System.Drawing.Font]::new("Arial", 13, [System.Drawing.FontStyle]::Bold)

try {
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.Clear([System.Drawing.Color]::FromArgb(20, 27, 45))
    $points = [System.Drawing.Point[]]@(
        [System.Drawing.Point]::new(24, 14),
        [System.Drawing.Point]::new(24, 50),
        [System.Drawing.Point]::new(49, 32)
    )
    $graphics.FillPolygon($accent, $points)
    $graphics.DrawString("V", $font, $white, 5, 5)

    $hIcon = $bitmap.GetHicon()
    try {
        $icon = [System.Drawing.Icon]::FromHandle($hIcon)
        $stream = [System.IO.File]::Create($iconPath)
        try { $icon.Save($stream) } finally { $stream.Dispose() }
    }
    finally {
        [VvnIconNative]::DestroyIcon($hIcon) | Out-Null
    }
}
finally {
    $font.Dispose()
    $accent.Dispose()
    $white.Dispose()
    $graphics.Dispose()
    $bitmap.Dispose()
}

Write-Host "Generated valid Windows application icon: $iconPath"
