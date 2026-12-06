$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Project = Join-Path $Root 'Lattice-AI'
$PythonExe = Join-Path $Project '.venv\Scripts\python.exe'
$Dist = Join-Path $Project 'lattice-web\dist'

if (-not (Test-Path $PythonExe)) {
    Write-Host 'Lattice AI is not set up yet. Double-click SETUP.bat first.' -ForegroundColor Red
    exit 1
}
if (-not (Test-Path $Dist)) {
    Write-Host 'The frontend build is missing. Run SETUP.bat again.' -ForegroundColor Red
    exit 1
}

$Existing = Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($Existing) {
    try {
        $null = Invoke-WebRequest 'http://127.0.0.1:8000/api/health' -UseBasicParsing -TimeoutSec 3
        Write-Host 'A Lattice API is already responding on port 8000. Opening it...' -ForegroundColor Green
        Start-Process 'http://127.0.0.1:8000'
        exit 0
    } catch {
        Write-Host 'Port 8000 is already occupied by another process. Close it or change the port before starting Lattice AI.' -ForegroundColor Red
        exit 1
    }
}

Write-Host 'Starting the FastAPI + ML server. Model loading may take a short while...' -ForegroundColor Cyan
# Force real mode even if a developer machine previously used the mock flag.
$env:MOCK = 'false'
$Arguments = @('-m', 'uvicorn', 'run_fullstack:app', '--host', '127.0.0.1', '--port', '8000')
$Server = Start-Process -FilePath $PythonExe -ArgumentList $Arguments -WorkingDirectory $Project -PassThru

$Ready = $false
for ($i = 0; $i -lt 180; $i++) {
    if ($Server.HasExited) {
        Write-Host 'The backend process exited before becoming ready. Check its server window for the Python error.' -ForegroundColor Red
        exit 1
    }
    try {
        $Response = Invoke-WebRequest 'http://127.0.0.1:8000/api/health' -UseBasicParsing -TimeoutSec 2
        if ($Response.StatusCode -ge 200 -and $Response.StatusCode -lt 500) { $Ready = $true; break }
    } catch { }
    Start-Sleep -Seconds 1
}

if (-not $Ready) {
    Write-Host 'The API did not become ready within the startup check. Keep the server window open and inspect its error output.' -ForegroundColor Yellow
    exit 1
}

Write-Host 'Lattice AI is ready.' -ForegroundColor Green
Write-Host 'Application: http://127.0.0.1:8000'
Write-Host 'API docs:    http://127.0.0.1:8000/docs'
Write-Host 'To stop: press Ctrl+C in the Lattice AI server window.'
Start-Process 'http://127.0.0.1:8000'
