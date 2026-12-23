# Klasörü arşivler, sonra GitHub'daki en yeni sürümü alır. Arsiv ve Yedek klasörlerine dokunmaz.
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
$kok = Split-Path $PSScriptRoot -Parent
$gecici = Join-Path ([IO.Path]::GetTempPath()) ('rade-' + [guid]::NewGuid().ToString('N'))
function Surum($k) { if ((Get-Content -Raw -Encoding UTF8 (Join-Path $k 'site/ayar.js')) -match "surum: '([^']+)'") { $Matches[1] } else { 'bilinmiyor' } }
try {
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
  New-Item -ItemType Directory $gecici | Out-Null
  Write-Host 'Yeni sürüm indiriliyor...'
  Invoke-WebRequest -UseBasicParsing 'https://github.com/Ramazandmrl/rade-piyasa/archive/refs/heads/main.zip' -OutFile (Join-Path $gecici 'yeni.zip')
  Expand-Archive (Join-Path $gecici 'yeni.zip') (Join-Path $gecici 'yeni')
  $yeni = (Get-ChildItem (Join-Path $gecici 'yeni') -Directory | Select-Object -First 1).FullName
  if (-not (Test-Path (Join-Path $yeni 'site/index.html'))) { throw 'İndirilen paket eksik.' }
  $eskiS = Surum $kok; $yeniS = Surum $yeni
  $arsiv = Join-Path $kok 'Arsiv'; New-Item -ItemType Directory -Force $arsiv, (Join-Path $kok 'Yedek') | Out-Null
  $zip = Join-Path $arsiv ("Rade-Piyasa-v$eskiS-" + (Get-Date -Format 'yyyy-MM-dd-HHmmss') + '.zip')
  Get-ChildItem $kok | Where-Object { $_.Name -notin 'Arsiv', 'Yedek' } | Compress-Archive -DestinationPath $zip
  Get-ChildItem $yeni | Copy-Item -Destination $kok -Recurse -Force
  Write-Host "Tamam. Eski sürüm: $eskiS, yeni sürüm: $yeniS"
  Write-Host "Eski hali arşivde: $zip"
} catch { Write-Host "Güncelleme tamamlanmadı. Eski halin Arsiv klasöründe durur. Neden: $($_.Exception.Message)" -ForegroundColor Red }
finally { if (Test-Path $gecici) { Remove-Item $gecici -Recurse -Force } }
