param([switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$previewUrl = 'http://127.0.0.1:4173/'
function Test-LunloPreview {
    try {
        $response = Invoke-WebRequest -Uri $previewUrl -UseBasicParsing -TimeoutSec 2
        return $response.StatusCode -eq 200 -and $response.Content.Contains('Lunlo')
    } catch { return $false }
}
if (-not (Test-LunloPreview)) {
    $previewNode = (Get-Command node.exe).Source
    $previewVite = Join-Path $PSScriptRoot 'node_modules\vite\bin\vite.js'
    if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'dist\index.html'))) {
        throw 'The website build is missing. Run npm run build in this folder first.'
    }
    Start-Process -FilePath $previewNode -ArgumentList @('"' + $previewVite + '"', 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort', '--configLoader', 'native') -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $PSScriptRoot '.preview.log') -RedirectStandardError (Join-Path $PSScriptRoot '.preview-error.log') | Out-Null
    $previewReady = $false
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        if (Test-LunloPreview) { $previewReady = $true; break }
        Start-Sleep -Milliseconds 200
    }
    if (-not $previewReady) { throw 'Preview could not start. See .preview-error.log in this folder.' }
}
Write-Output "Lunlo preview is running at $previewUrl"
if (-not $NoBrowser) { Start-Process $previewUrl }
