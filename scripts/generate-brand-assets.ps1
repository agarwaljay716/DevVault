Add-Type -AssemblyName System.Drawing

function New-VaultMark([int]$size, [string]$path, [bool]$icon = $false) {
  $bitmap = New-Object System.Drawing.Bitmap($size, $size)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.Clear([System.Drawing.Color]::FromArgb(11, 17, 36))
  $gradient = New-Object System.Drawing.Drawing2D.LinearGradientBrush([System.Drawing.Rectangle]::new(0, 0, $size, $size), [System.Drawing.Color]::FromArgb(94, 129, 244), [System.Drawing.Color]::FromArgb(55, 48, 163), 45)
  $radius = [int]($size * .24)
  $graphics.FillRoundedRectangle($gradient, 0, 0, $size, $size, $radius)
  $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::White, [Math]::Max(2, $size * .055))
  $points = @([System.Drawing.PointF]::new($size*.5,$size*.16), [System.Drawing.PointF]::new($size*.25,$size*.30), [System.Drawing.PointF]::new($size*.25,$size*.62), [System.Drawing.PointF]::new($size*.5,$size*.78), [System.Drawing.PointF]::new($size*.75,$size*.62), [System.Drawing.PointF]::new($size*.75,$size*.30), [System.Drawing.PointF]::new($size*.5,$size*.16))
  $graphics.DrawLines($pen, $points)
  $graphics.DrawLine($pen, $size*.5, $size*.78, $size*.5, $size*.44)
  $graphics.DrawLine($pen, $size*.25, $size*.30, $size*.5, $size*.44)
  $graphics.DrawLine($pen, $size*.75, $size*.30, $size*.5, $size*.44)
  $bitmap.Save($path, $(if ($icon) { [System.Drawing.Imaging.ImageFormat]::Icon } else { [System.Drawing.Imaging.ImageFormat]::Png }))
  $graphics.Dispose(); $gradient.Dispose(); $pen.Dispose(); $bitmap.Dispose()
}

function New-OpenGraph([string]$path) {
  $bitmap = New-Object System.Drawing.Bitmap(1200, 630)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush([System.Drawing.Rectangle]::new(0, 0, 1200, 630), [System.Drawing.Color]::FromArgb(6, 9, 19), [System.Drawing.Color]::FromArgb(22, 19, 74), 35)
  $graphics.FillRectangle($bg, 0, 0, 1200, 630)
  $glow = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(48, 67, 130, 238)); $graphics.FillEllipse($glow, 850, -70, 360, 360); $graphics.FillEllipse($glow, -90, 410, 360, 360)
  $panel = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(225, 11, 17, 36)); $graphics.FillRoundedRectangle($panel, 72, 70, 1056, 490, 36)
  $border = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(55, 185, 200, 255), 2); $graphics.DrawPath($border, (New-RoundedPath 72 70 1056 490 36))
  New-VaultMark 74 "$env:TEMP\devvault-mark.png"; $mark = [System.Drawing.Image]::FromFile("$env:TEMP\devvault-mark.png"); $graphics.DrawImage($mark, 136, 132, 74, 74)
  $white = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White); $blue = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(136, 162, 255)); $muted = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(174, 185, 214))
  $bold = New-Object System.Drawing.Font('Arial', 39, [System.Drawing.FontStyle]::Bold); $hero = New-Object System.Drawing.Font('Arial', 60, [System.Drawing.FontStyle]::Bold); $small = New-Object System.Drawing.Font('Arial', 23)
  $graphics.DrawString('DEVVAULT', $bold, $white, 234, 147); $graphics.DrawString('Everything Developers', $hero, $white, 136, 235); $graphics.DrawString('Need. One Vault.', $hero, $blue, 136, 315); $graphics.DrawString('Tools  |  GitHub repositories  |  courses  |  books  |  PDFs  |  tutorials', $small, $muted, 140, 422)
  $accent = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(109, 140, 255)); $graphics.FillRoundedRectangle($accent, 140, 490, 188, 8, 4)
  $bitmap.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $mark.Dispose(); $graphics.Dispose(); $bg.Dispose(); $glow.Dispose(); $panel.Dispose(); $border.Dispose(); $white.Dispose(); $blue.Dispose(); $muted.Dispose(); $bold.Dispose(); $hero.Dispose(); $small.Dispose(); $accent.Dispose(); $bitmap.Dispose()
}

function New-RoundedPath($x,$y,$w,$h,$r) {
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $path.AddArc($x, $y, $r*2, $r*2, 180, 90); $path.AddArc($x+$w-$r*2, $y, $r*2, $r*2, 270, 90)
  $path.AddArc($x+$w-$r*2, $y+$h-$r*2, $r*2, $r*2, 0, 90); $path.AddArc($x, $y+$h-$r*2, $r*2, $r*2, 90, 90); $path.CloseFigure(); return $path
}

if (-not ([System.Drawing.Graphics].GetMethod('FillRoundedRectangle'))) {
  Update-TypeData -TypeName System.Drawing.Graphics -MemberType ScriptMethod -MemberName FillRoundedRectangle -Value {
    param($brush,$x,$y,$w,$h,$r)
    $path = New-RoundedPath $x $y $w $h $r; $this.FillPath($brush, $path); $path.Dispose()
  } -Force
}

$public = Join-Path $PSScriptRoot '..\public'
New-VaultMark 64 (Join-Path $public 'favicon.ico') $true
New-VaultMark 180 (Join-Path $public 'apple-touch-icon.png')
New-OpenGraph (Join-Path $public 'og-preview.png')
