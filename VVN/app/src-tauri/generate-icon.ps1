$ErrorActionPreference = "Stop"
$iconDir = Join-Path $PSScriptRoot "icons"
$iconPath = Join-Path $iconDir "icon.ico"
[System.IO.Directory]::CreateDirectory($iconDir) | Out-Null

# Generate the ICO with Windows GDI+ so the resource compiler receives a
# standard Windows icon (BITMAPINFOHEADER), not a legacy DIB image.
Add-Type -AssemblyName System.Drawing

$bitmap = New-Object System.Drawing.Bitmap 64, 64, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.Clear([System.Drawing.Color]::FromArgb(20, 27, 45))

$accent = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(91, 192, 235))
$white = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
$points = [System.Drawing.Point[]]@(
    (New-Object System.Drawing.Point 24, 14),
    (New-Object System.Drawing.Point 24, 50),
    (New-Object System.Drawing.Point 49, 32)
)
$graphics.FillPolygon($accent, $points)
$graphics.DrawString("V", (New-Object System.Drawing.Font "Arial", 13, ([System.Drawing.FontStyle]::Bold)), $white, 5, 5)

$hIcon = $bitmap.GetHicon()
try {
    $icon = [System.Drawing.Icon]::FromHandle($hIcon)
    $stream = [System.IO.File]::Create($iconPath)
    try { $icon.Save($stream) } finally { $stream.Dispose(); $icon.Dispose() }
}
finally {
    Add-Type -Namespace Native -Name IconMethods -MemberDefinition '[System.Runtime.InteropServices.DllImport("user32.dll")] public static extern bool DestroyIcon(System.IntPtr hIcon);' -ErrorAction SilentlyContinue
    [Native.IconMethods]::DestroyIcon($hIcon) | Out-Null
    $graphics.Dispose()
    $bitmap.Dispose()
    $accent.Dispose()
    $white.Dispose()
}

Write-Host "Generated valid Windows application icon: $iconPath"
