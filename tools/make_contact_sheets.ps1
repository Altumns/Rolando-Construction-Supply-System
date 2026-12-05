Add-Type -AssemblyName System.Drawing
$projectRoot = Split-Path -Parent $PSScriptRoot
$captureRoot = Join-Path $projectRoot 'outputs\screenshots\full-ui'
$contactRoot = Join-Path $projectRoot 'outputs\screenshots'
$layouts = @(
    @{ Name = '1920x1080'; Width = 1920; Height = 1080 },
    @{ Name = '1440x900'; Width = 1440; Height = 900 },
    @{ Name = '1280x800'; Width = 1280; Height = 800 }
)
$thumbWidth = 480
$thumbHeight = 270
$labelHeight = 28
$columns = 4
$rows = 6
foreach ($layout in $layouts) {
    $canvas = New-Object System.Drawing.Bitmap ($columns * $thumbWidth), ($rows * ($thumbHeight + $labelHeight))
    $graphics = [System.Drawing.Graphics]::FromImage($canvas)
    $graphics.Clear([System.Drawing.Color]::FromArgb(248, 250, 252))
    $font = New-Object System.Drawing.Font 'Segoe UI', 11
    $brush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(15, 23, 42))
    $files = Get-ChildItem -LiteralPath $captureRoot -Filter ('*-' + $layout.Name + '.png') | Sort-Object Name
    for ($index = 0; $index -lt $files.Count; $index++) {
        $column = $index % $columns
        $row = [Math]::Floor($index / $columns)
        $x = $column * $thumbWidth
        $y = $row * ($thumbHeight + $labelHeight)
        $source = [System.Drawing.Image]::FromFile($files[$index].FullName)
        $graphics.DrawImage($source, $x, $y, $thumbWidth, $thumbHeight)
        $graphics.DrawString($files[$index].BaseName, $font, $brush, $x + 6, $y + $thumbHeight + 4)
        $source.Dispose()
    }
    $canvas.Save((Join-Path $contactRoot ('contact-' + $layout.Name + '.png')), [System.Drawing.Imaging.ImageFormat]::Png)
    $brush.Dispose()
    $font.Dispose()
    $graphics.Dispose()
    $canvas.Dispose()
}
