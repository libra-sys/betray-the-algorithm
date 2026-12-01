param([Parameter(Mandatory=$true)][string]$InputDir, [int]$MaxSize = 2048)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
foreach ($imageFile in Get-ChildItem -LiteralPath $InputDir -Filter '*.source.jpg' -File) {
  $image = [Drawing.Image]::FromFile($imageFile.FullName)
  try {
    $ratio = [Math]::Min([double]1, [double]$MaxSize / [double][Math]::Max($image.Width, $image.Height))
    $width = [Math]::Max(1, [int][Math]::Round($image.Width * $ratio))
    $height = [Math]::Max(1, [int][Math]::Round($image.Height * $ratio))
    $bitmap = [Drawing.Bitmap]::new($width, $height)
    try {
      $graphics = [Drawing.Graphics]::FromImage($bitmap)
      try {
        $graphics.CompositingQuality = [Drawing.Drawing2D.CompositingQuality]::HighQuality
        $graphics.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graphics.PixelOffsetMode = [Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $graphics.DrawImage($image, 0, 0, $width, $height)
      } finally { $graphics.Dispose() }
      $codec = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
      $encoderOptions = [Drawing.Imaging.EncoderParameters]::new(1)
      try {
        $encoderOptions.Param[0] = [Drawing.Imaging.EncoderParameter]::new([Drawing.Imaging.Encoder]::Quality, [long]94)
        $target = Join-Path $InputDir ($imageFile.Name.Replace('.source.jpg', '.resized.jpg'))
        $bitmap.Save($target, $codec, $encoderOptions)
      } finally { $encoderOptions.Dispose() }
    } finally { $bitmap.Dispose() }
  } finally { $image.Dispose() }
}
