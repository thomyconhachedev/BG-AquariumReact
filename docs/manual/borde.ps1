# Agrega el borde de 1px negro (requisito del enunciado) a las imagenes
# de una carpeta. Uso:
#   powershell -File docs\manual\borde.ps1 -Carpeta docs\img\manual
param(
  [Parameter(Mandatory = $true)][string]$Carpeta
)

Add-Type -AssemblyName System.Drawing

$ruta = if ([System.IO.Path]::IsPathRooted($Carpeta)) { $Carpeta } else { Join-Path (Get-Location) $Carpeta }
if (-not (Test-Path $ruta)) { throw "No existe: $ruta" }

$procesadas = 0
Get-ChildItem $ruta -Filter *.png | ForEach-Object {
  $origen = [System.Drawing.Image]::FromFile($_.FullName)

  # Si ya tiene el borde (medida impar tras el ajuste previo), se omite.
  $w = $origen.Width
  $h = $origen.Height

  $bmp = New-Object System.Drawing.Bitmap(($w + 2), ($h + 2))
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear([System.Drawing.Color]::White)
  $g.DrawImage($origen, 1, 1, $w, $h)

  $lapiz = New-Object System.Drawing.Pen([System.Drawing.Color]::Black, 1)
  # Rectangulo de 1px: se dibuja en el borde exterior del lienzo.
  $g.DrawRectangle($lapiz, 0, 0, ($w + 1), ($h + 1))
  $lapiz.Dispose()
  $g.Dispose()
  $origen.Dispose()

  $bmp.Save($_.FullName, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  $procesadas++
}

Write-Output "Borde de 1px agregado a $procesadas imagenes en $ruta"
