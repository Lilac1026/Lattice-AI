# $ErrorActionPreference = 'Stop'
# $ProgressPreference = 'SilentlyContinue'
# $Root = Split-Path -Parent $MyInvocation.MyCommand.Path
# $Project = Join-Path $Root 'Lattice-AI'

# function Stop-WithMessage([string]$Message) {
#     Write-Host "`nERROR: $Message" -ForegroundColor Red
#     throw $Message
# }

# function Invoke-Checked([string]$Program, [string[]]$Arguments, [string]$WorkingDirectory) {
#     Push-Location $WorkingDirectory
#     try {
#         & $Program @Arguments
#         if ($LASTEXITCODE -ne 0) {
#             Stop-WithMessage "$Program exited with code $LASTEXITCODE."
#         }
#     }
#     finally { Pop-Location }
# }

# Write-Host "`n[1/7] Checking Windows tools..." -ForegroundColor Cyan
# foreach ($tool in @('git', 'node', 'npm', 'py')) {
#     if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
#         Stop-WithMessage "$tool was not found. Install Git, Python 3.11, and Node.js, then run SETUP.bat again."
#     }
# }

# try { $null = & py -3.11 --version 2>&1 } catch { Stop-WithMessage 'Python 3.11 is required. Install Python 3.11.x with the Python Launcher.' }
# if ($LASTEXITCODE -ne 0) { Stop-WithMessage 'Python 3.11 is required. Install Python 3.11.x with the Python Launcher.' }

# $NodeText = (& node -p "process.versions.node").Trim()
# try { $NodeVersion = [version]($NodeText -replace '-.*$', '') } catch { Stop-WithMessage "Could not read Node.js version: $NodeText" }
# $NodeOk = (($NodeVersion.Major -eq 20) -and ($NodeVersion -ge [version]'20.19.0')) -or
#           (($NodeVersion.Major -eq 22) -and ($NodeVersion -ge [version]'22.12.0')) -or
#           ($NodeVersion.Major -gt 22)
# if (-not $NodeOk) { Stop-WithMessage "Node.js $NodeText is too old. Install Node.js 20.19+ or 22.12+ (or a newer supported major)." }

# $LfsCheck = & git lfs version 2>&1
# if ($LASTEXITCODE -ne 0) {
#     Stop-WithMessage 'Git LFS is required to download the real model weights and stored latent codes. Install Git LFS from https://git-lfs.com/, reopen PowerShell, and run SETUP.bat again.'
# }

# Write-Host "`n[2/7] Preparing Git LFS..." -ForegroundColor Cyan
# & git lfs install
# if ($LASTEXITCODE -ne 0) { Stop-WithMessage 'Could not initialize Git LFS.' }

# Write-Host "`n[3/7] Downloading the complete ML + backend + bundled frontend repository..." -ForegroundColor Cyan
# if (Test-Path $Project) {
#     if (-not (Test-Path (Join-Path $Project '.git'))) {
#         Stop-WithMessage "The folder '$Project' already exists but is not a Git repository. Rename or remove it and rerun SETUP.bat."
#     }
#     Write-Host 'Using the existing repository checkout (no destructive update will be made).' -ForegroundColor Yellow
# } else {
#     Invoke-Checked 'git' @('clone', '--depth', '1', 'https://github.com/rudraPratapSing-H/latticeGeneratorAi.git', $Project) $Root
# }
# Invoke-Checked 'git' @('lfs', 'pull') $Project

# Write-Host "`n[4/7] Verifying that Repo 2 includes its own frontend..." -ForegroundColor Cyan
# $FrontendTarget = Join-Path $Project 'lattice-web'
# if (-not (Test-Path (Join-Path $FrontendTarget 'package.json'))) {
#     Stop-WithMessage "The bundled frontend folder 'lattice-web' or its package.json was not found in the ML repository checkout. No separate frontend is silently substituted."
# }
# if (-not (Test-Path (Join-Path $FrontendTarget 'package-lock.json'))) {
#     Stop-WithMessage "The bundled frontend package-lock.json is missing. Inspect the repository frontend before proceeding."
# }

# Write-Host "`n[5/7] Creating the Python 3.11 environment..." -ForegroundColor Cyan
# $PythonExe = Join-Path $Project '.venv\Scripts\python.exe'
# if (-not (Test-Path $PythonExe)) {
#     Invoke-Checked 'py' @('-3.11', '-m', 'venv', '.venv') $Project
# }
# Invoke-Checked $PythonExe @('-m', 'pip', 'install', '--upgrade', 'pip') $Project

# Write-Host "`n[6/7] Installing Python dependencies and PyTorch..." -ForegroundColor Cyan
# Invoke-Checked $PythonExe @('-m', 'pip', 'install', '-r', 'requirements.txt') $Project
# if (Get-Command 'nvidia-smi' -ErrorAction SilentlyContinue) {
#     $GpuCheck = & nvidia-smi 2>&1
#     if ($LASTEXITCODE -eq 0) {
#         Write-Host 'NVIDIA GPU detected. Installing PyTorch 2.1.2 with CUDA 12.1 support...' -ForegroundColor Green
#         Invoke-Checked $PythonExe @('-m', 'pip', 'install', 'torch==2.1.2', '--index-url', 'https://download.pytorch.org/whl/cu121') $Project
#     } else {
#         Write-Host 'NVIDIA tooling was found but no working GPU was detected. Installing CPU PyTorch.' -ForegroundColor Yellow
#         Invoke-Checked $PythonExe @('-m', 'pip', 'install', 'torch==2.1.2', '--index-url', 'https://download.pytorch.org/whl/cpu') $Project
#     }
# } else {
#     Write-Host 'No NVIDIA GPU detected. Installing CPU PyTorch (real model code is retained; inference may be slower).' -ForegroundColor Yellow
#     Invoke-Checked $PythonExe @('-m', 'pip', 'install', 'torch==2.1.2', '--index-url', 'https://download.pytorch.org/whl/cpu') $Project
# }
# Invoke-Checked $PythonExe @('-m', 'pip', 'install', 'numpy<2') $Project

# Write-Host "`n[7/7] Building Repo 2's bundled frontend and checking ML assets..." -ForegroundColor Cyan
# $FrontendEnv = Join-Path $FrontendTarget '.env'
# @'
# VITE_API_URL=http://127.0.0.1:8000
# VITE_USE_MOCK=false
# VITE_ENABLE_IMPLANT=false
# '@ | Set-Content -Path $FrontendEnv -Encoding ASCII
# Invoke-Checked 'npm' @('ci') $FrontendTarget
# Invoke-Checked 'npm' @('run', 'build') $FrontendTarget

# $Runner = @'
# from pathlib import Path
# from fastapi.staticfiles import StaticFiles
# from server.app import app

# ROOT = Path(__file__).resolve().parent
# FRONTEND_DIST = ROOT / "lattice-web" / "dist"
# if not FRONTEND_DIST.is_dir():
#     raise RuntimeError(
#         f"Frontend build not found at {FRONTEND_DIST}. Run SETUP.bat again."
#     )

# # Keep the original backend API routes. Mount the built React frontend last,
# # so the browser UI and API are served by this same FastAPI process.
# app.mount("/", StaticFiles(directory=str(FRONTEND_DIST), html=True), name="frontend")
# '@
# Set-Content -Path (Join-Path $Project 'run_fullstack.py') -Value $Runner -Encoding UTF8

# $CheckScript = Join-Path $Project 'scripts\check_env.py'
# if (Test-Path $CheckScript) {
#     Write-Host 'Running the repository environment/model-file check...' -ForegroundColor Cyan
#     Push-Location $Project
#     try {
#         & $PythonExe 'scripts/check_env.py'
#         if ($LASTEXITCODE -ne 0) {
#             Write-Host 'The repository check reported a problem. Review its output; real ML readiness is not verified yet.' -ForegroundColor Yellow
#         }
#     } finally { Pop-Location }
# } else {
#     Write-Host 'Repository environment checker not found; skipped.' -ForegroundColor Yellow
# }

# Write-Host "`n============================================================" -ForegroundColor Green
# Write-Host 'SETUP FILES ARE READY' -ForegroundColor Green
# Write-Host "Project folder: $Project"
# Write-Host 'Next: open this folder in VS Code, then double-click START.bat.'
# Write-Host 'This setup uses ONLY Repo 2. It keeps Repo 2 own bundled frontend and actual ML code/model assets.' -ForegroundColor Green
# Write-Host "============================================================`n" -ForegroundColor Green

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Project = Join-Path $Root 'Lattice-AI'

function Stop-WithMessage([string]$Message) {
    Write-Host "`nERROR: $Message" -ForegroundColor Red
    throw $Message
}

function Invoke-Checked([string]$Program, [string[]]$Arguments, [string]$WorkingDirectory) {
    Push-Location $WorkingDirectory
    try {
        & $Program @Arguments
        if ($LASTEXITCODE -ne 0) {
            Stop-WithMessage "$Program exited with code $LASTEXITCODE."
        }
    }
    finally {
        Pop-Location
    }
}

Write-Host "`n[1/7] Checking Windows tools and the source checkout..." -ForegroundColor Cyan
foreach ($tool in @('git', 'node', 'npm', 'py')) {
    if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
        Stop-WithMessage "$tool was not found. Install Git, Python 3.11, and Node.js, then run SETUP.bat again."
    }
}

try {
    $null = & py -3.11 --version 2>&1
} catch {
    Stop-WithMessage 'Python 3.11 is required. Install Python 3.11.x with the Python Launcher.'
}
if ($LASTEXITCODE -ne 0) {
    Stop-WithMessage 'Python 3.11 is required. Install Python 3.11.x with the Python Launcher.'
}

$NodeText = (& node -p "process.versions.node").Trim()
try {
    $NodeVersion = [version]($NodeText -replace '-.*$', '')
} catch {
    Stop-WithMessage "Could not read Node.js version: $NodeText"
}
$NodeOk = (($NodeVersion.Major -eq 20) -and ($NodeVersion -ge [version]'20.19.0')) -or
          (($NodeVersion.Major -eq 22) -and ($NodeVersion -ge [version]'22.12.0')) -or
          ($NodeVersion.Major -gt 22)
if (-not $NodeOk) {
    Stop-WithMessage "Node.js $NodeText is too old. Install Node.js 20.19+ or 22.12+ (or a newer supported major)."
}

$LfsCheck = & git lfs version 2>&1
if ($LASTEXITCODE -ne 0) {
    Stop-WithMessage 'Git LFS is required for the model weights and stored latent codes. Install Git LFS from https://git-lfs.com/, reopen PowerShell, and run SETUP.bat again.'
}

if (-not (Test-Path $Project -PathType Container)) {
    Stop-WithMessage "The bundled application source folder '$Project' was not found. Clone the Lilac1026/Lattice-AI repository; do not use a source ZIP."
}

# The setup script must be run from the top-level Lilac1026/Lattice-AI Git checkout.
$RepoTopOutput = & git -C $Root rev-parse --show-toplevel 2>$null
if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace(($RepoTopOutput | Select-Object -First 1))) {
    Stop-WithMessage 'This folder is not a Git checkout. Clone https://github.com/Lilac1026/Lattice-AI.git with Git, then run SETUP.bat from the cloned folder.'
}
$RepoTop = [System.IO.Path]::GetFullPath(($RepoTopOutput | Select-Object -First 1).Trim())
$RootFull = [System.IO.Path]::GetFullPath($Root)
$Separators = [char[]]@([System.IO.Path]::DirectorySeparatorChar, [System.IO.Path]::AltDirectorySeparatorChar)
$RepoTop = $RepoTop.TrimEnd($Separators)
$RootFull = $RootFull.TrimEnd($Separators)
if (-not [string]::Equals($RepoTop, $RootFull, [System.StringComparison]::OrdinalIgnoreCase)) {
    Stop-WithMessage 'Run SETUP.bat from the top-level folder of your Lilac1026/Lattice-AI clone, not from a nested directory.'
}

Write-Host "`n[2/7] Preparing Git LFS..." -ForegroundColor Cyan
& git lfs install
if ($LASTEXITCODE -ne 0) {
    Stop-WithMessage 'Could not initialize Git LFS.'
}

Write-Host "`n[3/7] Fetching this repository's own Git LFS assets..." -ForegroundColor Cyan
# Important: run LFS from $Root (the user's repository), never from the nested source folder.
Invoke-Checked 'git' @('lfs', 'pull') $Root

Write-Host "`n[4/7] Verifying the application source bundled in this repository..." -ForegroundColor Cyan
$RequiredFiles = @(
    'requirements.txt',
    'scripts\check_env.py',
    'server\app.py',
    'lattice-web\package.json',
    'lattice-web\package-lock.json',
    'results\best_model.pt',
    'results\best_c_model.pt',
    'q1.pt',
    'encoded_codes.npz',
    'core\tables\reach_table.npz'
)
foreach ($RelativePath in $RequiredFiles) {
    $RequiredPath = Join-Path $Project $RelativePath
    if (-not (Test-Path $RequiredPath -PathType Leaf)) {
        Stop-WithMessage "A required source or model file is missing: Lattice-AI\$RelativePath. Check out the repository files and run Git LFS pull from the repository root."
    }
}
$FrontendTarget = Join-Path $Project 'lattice-web'

Write-Host "`n[5/7] Creating the Python 3.11 environment..." -ForegroundColor Cyan
$PythonExe = Join-Path $Project '.venv\Scripts\python.exe'
if (-not (Test-Path $PythonExe)) {
    Invoke-Checked 'py' @('-3.11', '-m', 'venv', '.venv') $Project
}
Invoke-Checked $PythonExe @('-m', 'pip', 'install', '--upgrade', 'pip') $Project

Write-Host "`n[6/7] Installing Python dependencies and PyTorch..." -ForegroundColor Cyan
Invoke-Checked $PythonExe @('-m', 'pip', 'install', '-r', 'requirements.txt') $Project
if (Get-Command 'nvidia-smi' -ErrorAction SilentlyContinue) {
    $GpuCheck = & nvidia-smi 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host 'NVIDIA GPU detected. Installing PyTorch 2.1.2 with CUDA 12.1 support...' -ForegroundColor Green
        Invoke-Checked $PythonExe @('-m', 'pip', 'install', 'torch==2.1.2', '--index-url', 'https://download.pytorch.org/whl/cu121') $Project
    } else {
        Write-Host 'NVIDIA tooling was found but no working GPU was detected. Installing CPU PyTorch.' -ForegroundColor Yellow
        Invoke-Checked $PythonExe @('-m', 'pip', 'install', 'torch==2.1.2', '--index-url', 'https://download.pytorch.org/whl/cpu') $Project
    }
} else {
    Write-Host 'No NVIDIA GPU detected. Installing CPU PyTorch (real model code is retained; inference may be slower).' -ForegroundColor Yellow
    Invoke-Checked $PythonExe @('-m', 'pip', 'install', 'torch==2.1.2', '--index-url', 'https://download.pytorch.org/whl/cpu') $Project
}
Invoke-Checked $PythonExe @('-m', 'pip', 'install', 'numpy<2') $Project

Write-Host "`n[7/7] Building the bundled frontend and validating real ML assets..." -ForegroundColor Cyan
$FrontendEnv = Join-Path $FrontendTarget '.env'
@'
VITE_API_URL=http://127.0.0.1:8000
VITE_USE_MOCK=false
VITE_ENABLE_IMPLANT=false
'@ | Set-Content -Path $FrontendEnv -Encoding ASCII
Invoke-Checked 'npm' @('ci') $FrontendTarget
Invoke-Checked 'npm' @('run', 'build') $FrontendTarget

$Runner = @'
from pathlib import Path
from fastapi.staticfiles import StaticFiles
from server.app import app

ROOT = Path(__file__).resolve().parent
FRONTEND_DIST = ROOT / "lattice-web" / "dist"
if not FRONTEND_DIST.is_dir():
    raise RuntimeError(
        f"Frontend build not found at {FRONTEND_DIST}. Run SETUP.bat again."
    )

# Keep the original backend API routes. Mount the built React frontend last,
# so the browser UI and API are served by this same FastAPI process.
app.mount("/", StaticFiles(directory=str(FRONTEND_DIST), html=True), name="frontend")
'@
Set-Content -Path (Join-Path $Project 'run_fullstack.py') -Value $Runner -Encoding UTF8

$CheckScript = Join-Path $Project 'scripts\check_env.py'
Push-Location $Project
try {
    & $PythonExe 'scripts/check_env.py'
    if ($LASTEXITCODE -ne 0) {
        Stop-WithMessage 'The real-ML environment check failed. Setup is not complete. Resolve missing model files, Git LFS pointers, or Python environment errors and rerun SETUP.bat.'
    }
} finally {
    Pop-Location
}

Write-Host "`n============================================================" -ForegroundColor Green
Write-Host 'SETUP COMPLETED SUCCESSFULLY' -ForegroundColor Green
Write-Host "Project folder: $Project"
Write-Host 'Source code and Git LFS assets were taken from this Lilac1026/Lattice-AI checkout.' -ForegroundColor Green
Write-Host 'No separate application repository was cloned.' -ForegroundColor Green
Write-Host 'Next: open this folder in VS Code, then double-click START.bat.'
Write-Host "============================================================`n" -ForegroundColor Green
