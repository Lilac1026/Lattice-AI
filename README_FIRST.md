# Lattice AI – Repo 2 only (Windows one-click bootstrap)

## The simplified decision

This package uses **only** the repository below:

- ML + FastAPI backend + its bundled React/Three.js frontend: https://github.com/rudraPratapSing-H/latticeGeneratorAi

It does **not** clone or require:
- https://github.com/ItsDevannshhh/lattice-web (standalone frontend copy)
- https://github.com/DevKan009/AIManthanBackend (separate backend with simulated candidate predictions)

The ML repository already contains its own `lattice-web/` folder. Setup keeps that bundled frontend instead of downloading and overwriting it with the separate frontend repository. This avoids duplicate frontend copies and keeps the frontend/backend pairing supplied by Repo 2.

## What this ZIP is

This is a small Windows bootstrap package, **not a source-inclusive ZIP**. It downloads Repo 2 and its Git LFS assets when you run setup. The source code and large model/data assets are not embedded in this ZIP. A working internet connection and sufficient disk space are required during first-time setup.

The setup does not intentionally switch the frontend to browser mock mode or replace the ML engine with random predictions. It configures `VITE_USE_MOCK=false` and uses Repo 2's backend and bundled frontend. The repository's own environment checker is run at the end; review its output for missing model files or environment issues.

## Prerequisites

Install these before setup:

1. Git for Windows: https://git-scm.com/download/win
2. Git LFS: https://git-lfs.com/
3. Python 3.11.x (include the Python Launcher `py`): https://www.python.org/downloads/
4. Node.js 20.19+ or 22.12+: https://nodejs.org/
5. VS Code (optional): https://code.visualstudio.com/

## First run

1. Extract this ZIP to a normal writable folder, e.g. `D:\LatticeAI`.
2. Double-click `SETUP.bat`. This clones Repo 2, fetches its LFS assets, installs Python and Node dependencies, and builds the frontend bundled inside Repo 2.
3. Open the generated `Lattice-AI` folder in VS Code.
4. Double-click `START.bat` whenever you want to run the project.

## Local URLs

- Application: http://127.0.0.1:8000
- FastAPI docs: http://127.0.0.1:8000/docs
- Health: http://127.0.0.1:8000/api/health

The server runs in a separate console window. Press Ctrl+C in that server window to stop it.

## Notes

- Python 3.11 is used to match Repo 2's documented environment/checks.
- Setup chooses the CUDA 12.1 PyTorch 2.1.2 wheel when `nvidia-smi` detects a working NVIDIA GPU; otherwise it installs CPU PyTorch. CPU inference can be slower.
- The implant UI is disabled because Repo 2's documentation says its implant backend is not ready for real mode. The ML and main lattice-design workflow are not disabled by this setting.
- If the environment checker reports missing model weights or Git LFS pointer files, resolve those before expecting actual ML inference to run.
- This is local Windows setup only; deployment is a later stage.
- Review Repo 2's license before redistribution or public deployment.
