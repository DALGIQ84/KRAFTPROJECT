@echo off
rem KRAFTPROJECT: slaga ikonite na failovete .kraft .kspace .kraftspace .kcut .kcnc v Windows.
rem Chrome registrira failovete na instaliranata programa, no v Windows ne im slaga ikona.
rem Tozi fail tegli ikonite ot dalgiq84.github.io i gi zakacha kam tipovete, koito Chrome e registriral.
rem Pusni go pak, ako ikonite izcheznat sled preinstalirane na KRAFTPROJECT.
powershell -NoProfile -ExecutionPolicy Bypass -Command "$s=[IO.File]::ReadAllText('%~f0'); iex ($s.Substring($s.LastIndexOf('#PS' + 'START#')+9))"
pause
exit /b
#PSSTART#
$ErrorActionPreference = 'Stop'
$dir = Join-Path $env:LOCALAPPDATA 'KRAFTPROJECT\icons'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$base = 'https://dalgiq84.github.io/KRAFTPROJECT/windows/'
$map = @{ 'kraft' = 'kraftplan'; 'kspace' = 'kraftspace'; 'kraftspace' = 'kraftspace'; 'kcut' = 'kraftcut'; 'kcnc' = 'kraftcnc' }
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$done = 0
foreach ($ext in $map.Keys) {
  $ico = Join-Path $dir ($map[$ext] + '.ico')
  try { Invoke-WebRequest -UseBasicParsing -Uri ($base + $map[$ext] + '.ico') -OutFile $ico } catch { Write-Host "Ne moga da izteglya ikonata za .$ext : $_"; continue }
  $progIds = @()
  $owp = "HKCU:\Software\Classes\.$ext\OpenWithProgids"
  if (Test-Path $owp) { $progIds += (Get-Item $owp).Property }
  $def = (Get-Item "HKCU:\Software\Classes\.$ext" -ErrorAction SilentlyContinue)
  if ($def) { $v = $def.GetValue(''); if ($v) { $progIds += $v } }
  $uc = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\FileExts\.$ext\UserChoice"
  if (Test-Path $uc) { $v = (Get-ItemProperty $uc -ErrorAction SilentlyContinue).ProgId; if ($v) { $progIds += $v } }
  $progIds = $progIds | Where-Object { $_ } | Select-Object -Unique
  if (-not $progIds) { Write-Host ".$ext : Chrome ne e registriral tozi tip (instalirai KRAFTPROJECT ot Chrome)."; continue }
  foreach ($p in $progIds) {
    $k = "HKCU:\Software\Classes\$p\DefaultIcon"
    if (-not (Test-Path $k)) { New-Item -Force -Path $k | Out-Null }
    Set-Item -Path $k -Value ('"' + $ico + '",0')
    Write-Host ".$ext -> $p : OK"
    $done++
  }
}
Add-Type -Namespace K -Name S -MemberDefinition '[DllImport("shell32.dll")] public static extern void SHChangeNotify(int e, int f, IntPtr a, IntPtr b);'
[K.S]::SHChangeNotify(0x08000000, 0, [IntPtr]::Zero, [IntPtr]::Zero)
try { & ie4uinit.exe -show } catch {}
Write-Host ''
if ($done) { Write-Host "Gotovo. Ako ikonite ne se poyavyat vednaga, zatvori i otvori papkata (ili restartirai kompyutara)." } else { Write-Host 'Nishto ne e promeneno.' }
