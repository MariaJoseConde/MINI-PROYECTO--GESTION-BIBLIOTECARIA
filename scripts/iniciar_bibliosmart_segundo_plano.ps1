$ErrorActionPreference = 'SilentlyContinue'
$ProjectDir = "c:\Users\MAJO\OneDrive\Documents\JAVIER HUMBERTO PINTO\GESTION BIBLIOTECARIA\MINI-PROYECTO--GESTION-BIBLIOTECARIA"
$NodeDir = "C:\Users\MAJO\AppData\Local\Microsoft\WinGet\Packages\OpenJS.NodeJS.LTS_Microsoft.Winget.Source_8wekyb3d8bbwe\node-v24.20.0-win-x64"
$PhpExe = "C:\xampp\php\php.exe"

$env:PATH = "$NodeDir;$env:PATH"
Set-Location $ProjectDir

# Iniciar Backend PHP en puerto 8000 si no está escuchando
$port8000 = Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue
if (-not $port8000 -and (Test-Path $PhpExe)) {
    Start-Process -FilePath $PhpExe -ArgumentList "-S 0.0.0.0:8000 index.php" -WorkingDirectory $ProjectDir -WindowStyle Hidden
}

# Iniciar Frontend + Gateway Express en puerto 3000 si no está escuchando
$port3000 = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if (-not $port3000) {
    $TsxCli = Join-Path $ProjectDir "node_modules\tsx\dist\cli.mjs"
    $NodeExe = Join-Path $NodeDir "node.exe"
    if (-not (Test-Path $NodeExe)) { $NodeExe = "node" }
    Start-Process -FilePath $NodeExe -ArgumentList "`"$TsxCli`" server.ts" -WorkingDirectory $ProjectDir -WindowStyle Hidden
}
