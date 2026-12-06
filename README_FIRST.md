# Lattice AI

**AI-assisted inverse design of 3D truss-lattice structures, guided by learned mechanical-property models and checked with a physics-based solver.**

Lattice AI is a research and engineering prototype for exploring lightweight lattice designs against user-defined mechanical targets. A user specifies the properties they want; the application searches for promising lattice geometries, decodes candidate structures, and evaluates them with a beam-based physics solver. Neural-network predictions help guide the search, but a prediction alone is not treated as proof that a design meets its target.

This repository contains the application source code, trained model/data assets, the bundled web frontend, and Windows setup/launch scripts. The application lives in the `Lattice-AI/` subdirectory. The setup process uses the source and Git LFS assets already tracked by **this repository**; it does not clone a separate application repository.

---

## Table of contents

- [What Lattice AI does](#what-lattice-ai-does)
- [Key capabilities](#key-capabilities)
- [How the design pipeline works](#how-the-design-pipeline-works)
- [Supported material and design targets](#supported-material-and-design-targets)
- [Technology stack](#technology-stack)
- [Repository structure](#repository-structure)
- [Getting started on Windows](#getting-started-on-windows)
- [Running the application](#running-the-application)
- [AI Assistant configuration](#ai-assistant-configuration)
- [API overview](#api-overview)
- [Real-model mode, verification, and limitations](#real-model-mode-verification-and-limitations)
- [Experimental implant-related modules](#experimental-implant-related-modules)
- [Roadmap](#roadmap)
- [Research background and attribution](#research-background-and-attribution)
- [Troubleshooting](#troubleshooting)

## What Lattice AI does

Lattice AI searches for 3D truss-lattice candidates whose mechanical behaviour is close to a requested target. The current design workflow considers directional stiffness, strength, relative density, and estimated mass. It combines a learned latent representation with inverse optimisation and solver-based evaluation:

- A trained predictor estimates candidate mechanical properties and helps narrow the search.
- A variational autoencoder (VAE) represents and decodes lattice structures through a 48-dimensional latent representation.
- Inverse search adjusts promising latent codes and density values to move candidate predictions towards the requested target.
- A beam-based physics solver re-evaluates decoded candidates. Solver-verified values are used for final candidate evaluation and ranking.

The distinction between prediction and verification is central to the project: a candidate is not considered a successful match merely because the neural predictor estimates that it meets the target.

## Key capabilities

- **Target-driven lattice design:** Search for 3D truss-lattice candidates using requested stiffness, strength, and relative-density targets.
- **Learned property prediction:** Estimate mechanical properties using trained PyTorch models and a 48-value latent lattice representation.
- **Inverse search and optimisation:** Rank stored latent codes, optimise promising candidates, and decode the resulting codes into lattice geometries.
- **Physics-based verification:** Evaluate decoded candidates with the beam-based lattice solver and use verified properties for final ranking.
- **Progress-aware design jobs:** Run longer searches as background jobs, inspect job status and progress, stream updates using Server-Sent Events (SSE), and cancel queued or running jobs.
- **Dig Deeper refinement:** Continue an existing search from promising candidates found in earlier rounds, with round history and improvement tracking.
- **3D web experience:** Explore the design workflow and lattice geometry through the bundled React and Three.js-based frontend.
- **Lattice AI Assistant:** Ask questions about the platform and lattice-design workflow. A built-in domain-knowledge fallback is available; live LLM responses require provider credentials.

## How the design pipeline works

1. **Validate the request.** The API checks the material, requested targets, weight constraints, and whether the requested properties are within or near the range covered by the available dataset.
2. **Find promising starting points.** Stored lattice codes are evaluated with the trained property predictor. Each lattice is represented by a 48-dimensional latent code.
3. **Steer candidates towards the target.** Gradient-based optimisation adjusts promising latent codes and density so predicted properties move closer to the requested values.
4. **Decode the lattice.** The VAE decodes the optimised latent representation into a 3D truss-lattice structure.
5. **Verify with the solver.** The beam-based physics solver evaluates the decoded structure. Solver-verified values are used for final candidate evaluation and ranking.
6. **Refine when needed.** The search can expand its candidate pool, and **Dig Deeper** can launch additional rounds from the best candidates found so far.

The documented search strategy can progressively evaluate larger candidate pools (100, 300, and 1,000 starting candidates). Search termination depends on the configured match, improvement, and time-budget conditions.

## Supported material and design targets

The current design API exposes **Ti-6Al-4V (Ti64)** as its supported material. The material properties configured for the current workflow are:

| Material property | Current value |
| --- | ---: |
| Elastic modulus | 114 GPa |
| Yield strength | 880 MPa |
| Solid density | 4.43 g/cm³ |

The search considers directional stiffness, strength, relative density, and estimated mass. Do not assume that other materials are calibrated or supported by the current model and solver configuration.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Backend API | Python 3.11, FastAPI, Pydantic, Uvicorn |
| Machine learning | PyTorch 2.1.2, variational autoencoder (VAE), neural property predictor, NumPy, SciPy |
| Physics and geometry | Beam-based lattice solver, Trimesh, Shapely |
| Frontend | React 19, TypeScript, Vite 8 |
| 3D visualisation | Three.js, React Three Fiber, Drei |
| Frontend data and UI | TanStack Query, Axios, Tailwind CSS, Radix UI |
| Progress updates | Server-Sent Events (SSE) |

## Repository structure

The GitHub repository contains both the application and the Windows helper scripts. The application source is bundled in `Lattice-AI/` and is tracked as ordinary files in this repository; it is not a Git submodule.

```text
Lattice-AI/                         # GitHub repository root
├── Lattice-AI/                     # Application source directory
│   ├── core/                       # Search, solver, reachability and geometry integration
│   ├── server/                     # FastAPI routes, jobs and application services
│   ├── lattice-web/                # React + TypeScript + Three.js frontend
│   ├── models/                     # VAE and model definitions
│   ├── fwdTrain/                   # Forward-model training and evaluation code
│   ├── invOpt/                     # Inverse optimisation code
│   ├── dataGeneration/              # Lattice data-generation utilities
│   ├── data/                       # Supporting datasets and masks
│   ├── strength-labels/             # Strength-label and beam-solver utilities
│   ├── scripts/                    # Environment checks and project utilities
│   ├── tests/                      # Backend and workflow tests
│   ├── docs/                       # Technical and review documentation
│   ├── demo/                       # Stored demonstration cases
│   ├── mock/                       # Mock/test fixtures (not the default runtime mode)
│   ├── results/
│   │   ├── best_model.pt           # VAE weights (Git LFS)
│   │   └── best_c_model.pt         # Stiffness-head weights (Git LFS)
│   ├── core/tables/reach_table.npz # Reachability table (Git LFS)
│   ├── q1.pt                       # Trained predictor (Git LFS)
│   ├── encoded_codes.npz           # Stored latent lattice codes (Git LFS)
│   ├── run_fullstack.py            # Integrated application runner
│   └── requirements.txt            # Python dependencies
├── SETUP.bat                       # One-time Windows setup entry point
├── setup.ps1                       # Environment, LFS, model and frontend setup
├── START.bat                       # Application launch entry point
├── start.ps1                       # Starts the integrated local application
├── README_FIRST.md                 # Additional quick-start/setup notes
├── CONTENTS.txt                    # Package contents notes
└── sample_femoral_stem.stl         # Sample STL mesh
```

### Model and data assets

The following large assets are tracked using **this repository's Git LFS configuration**:

- `Lattice-AI/core/tables/reach_table.npz`
- `Lattice-AI/encoded_codes.npz`
- `Lattice-AI/q1.pt`
- `Lattice-AI/results/best_c_model.pt`
- `Lattice-AI/results/best_model.pt`

A successful setup validates the presence of the required model/data files. It does not, by itself, establish scientific validity or guarantee that every possible design target can be achieved.

## Getting started on Windows

The supplied `.bat` and PowerShell scripts are intended for a local Windows environment.

### Prerequisites

Install the following before running setup:

- **Git for Windows**
- **Git LFS** — required for the trained model weights and stored latent-code/reachability assets
- **Python 3.11.x**, including the Python Launcher (`py`)
- **Node.js 20.19+ or 22.12+**, with npm
- **PowerShell** (included with supported Windows installations)
- A working internet connection for the first-time Git LFS fetch and Python/Node dependency installation
- An NVIDIA GPU with a compatible CUDA 12.1 setup is optional; CPU execution is supported but can be slower

Visual Studio Code is optional.

### 1. Clone this repository

Use Git rather than GitHub's **Download ZIP** option. The model/data assets are stored in Git LFS, and the setup process expects a Git checkout.

```powershell
git clone https://github.com/Lilac1026/Lattice-AI.git
cd Lattice-AI
```

### 2. Fetch this repository's Git LFS assets

```powershell
git lfs install
git lfs pull
```

These commands fetch the LFS objects associated with `Lilac1026/Lattice-AI`. The setup does **not** clone `rudraPratapSing-H/latticeGeneratorAi` or another separate application repository.

### 3. Run the one-time setup

Double-click `SETUP.bat`, or run it from PowerShell:

```powershell
.\SETUP.bat
```

The setup script:

1. Checks that Git, Git LFS, Python 3.11 and Node.js are available.
2. Initialises Git LFS and fetches the assets from this repository's own remote.
3. Verifies that the bundled backend, frontend, model and data files are present.
4. Creates the Python virtual environment and installs backend dependencies.
5. Selects PyTorch 2.1.2 with CUDA 12.1 support when a compatible NVIDIA GPU is detected; otherwise, it installs the CPU build.
6. Installs the bundled frontend dependencies and builds the React application.
7. Runs the environment/model-file checker and stops if required real model assets are missing or are still Git LFS pointer files.

The setup reuses the source already present in this repository. It does not need a nested Git checkout inside `Lattice-AI/` and does not clone a separate application repository.

## Running the application

After setup completes, double-click `START.bat`, or run:

```powershell
.\START.bat
```

The launcher starts the integrated FastAPI application and opens the local web interface when the backend is ready. Keep the server console open while using the application. To stop the server, press **Ctrl+C** in that console window.

### Local addresses

| Service | URL |
| --- | --- |
| Lattice AI application | `http://127.0.0.1:8000` |
| FastAPI interactive documentation | `http://127.0.0.1:8000/docs` |
| Backend health check | `http://127.0.0.1:8000/api/health` |

Port `8000` must be available before launch.

## AI Assistant configuration

The backend includes a domain-aware Lattice AI Assistant. If no external model is configured, it can provide a limited built-in knowledge-base response. Live LLM responses require credentials for a supported provider.

| Variable | Purpose |
| --- | --- |
| `AI_API_KEY` | API key for the selected provider |
| `AI_PROVIDER` | Provider selection: `gemini`, `openai`, or `anthropic` |
| `AI_MODEL` | Optional model-name override supported by the selected provider |

For example, set the provider and key in PowerShell before starting the application:

```powershell
$env:AI_PROVIDER = "gemini"
$env:AI_API_KEY = "your-api-key"
# Optional:
$env:AI_MODEL = "your-supported-model-name"
.\START.bat
```

Do not commit API keys, tokens, or other secrets to GitHub.

## API overview

The FastAPI service exposes endpoints for the main design workflow, including:

| Endpoint | Purpose |
| --- | --- |
| `GET /api/health` | Backend and model readiness information |
| `GET /api/materials` | List configured materials |
| `GET /api/limits` | Dataset-supported target ranges |
| `POST /api/reach` | Check target reachability and nearest achievable values |
| `POST /api/designs` | Submit a lattice-design job |
| `GET /api/jobs/{job_id}` | Read job status, progress and results |
| `GET /api/jobs/{job_id}/events` | Stream job updates using Server-Sent Events |
| `POST /api/jobs/{job_id}/cancel` | Cancel a queued or running job |
| `POST /api/jobs/{job_id}/dig-deeper` | Launch an additional refinement round |
| `GET /api/designs/{design_id}` | Retrieve a saved candidate design |

For request schemas and the complete interactive endpoint list, open Swagger UI at `http://127.0.0.1:8000/docs` after the server starts.

## Real-model mode, verification, and limitations

- The supplied setup configures the frontend with `VITE_USE_MOCK=false`, and the start script forces the backend's real-model mode (`MOCK=false`). Mock fixtures and test helpers remain in the repository for development and automated tests; they are not intended to silently replace the default ML workflow.
- The environment checker verifies that required model/data assets are present and readable. A successful check does not prove every model prediction or solver result is scientifically validated.
- Predicted properties guide candidate search. Final match status is based on the physics-solver verification path.
- The current design API exposes Ti-6Al-4V (Ti64); do not assume other materials are calibrated or supported.
- Estimated mass depends on the configured material density and part volume.
- CPU inference is supported but may be substantially slower than inference on a compatible NVIDIA GPU.
- Search results depend on the training data, stored latent codes, model weights, solver assumptions, target range and search settings. The application may report that a target is infeasible or outside the covered design space.

## Experimental implant-related modules

The source tree contains STL-based implant geometry/zone workflows and a Bone Implant Studio service. However, the supplied Windows setup sets `VITE_ENABLE_IMPLANT=false`, so the implant UI is **disabled in the default setup configuration**.

These modules should be treated as experimental research and design-prototyping code only. They are not a certified medical device and must not be used as a source of clinical advice or patient-specific biomechanical validation. The included `sample_femoral_stem.stl` is a sample mesh asset, not a validated implant design. Any safety, load, or material assumptions require independent engineering and clinical validation before real-world use.

## Roadmap

The following are future development goals, not features claimed as completed in the current setup:

- Add a proper database-backed persistence layer for application data, jobs and design history.
- Continue refining the existing design, refinement and assistant workflows while preserving real backend and ML behaviour.
- Improve validation, error handling, tests and documentation around the end-to-end design pipeline.
- Prepare a production deployment configuration after persistence, storage, security and operational requirements have been addressed.

## Research background and attribution

The lattice representation and generative-model foundation are based on the research work:

**Zheng, L., Karapiperis, K., Kumar, S., & Kochmann, D. M. (2023).** *Unifying the design space and optimizing linear and nonlinear truss metamaterials by generative modeling.* Nature Communications, 14, 7563.

- Research paper: <https://www.nature.com/articles/s41467-023-42068-x>
- Original research code: <https://github.com/li-zhengz/UnifyingTrussDesignSpace>
- Earlier application/source reference: <https://github.com/rudraPratapSing-H/latticeGeneratorAi>

The earlier application/source reference is included for provenance and acknowledgement only. The current setup uses the source files and Git LFS assets bundled in this repository; it does not clone or require that separate repository during setup. Preserve the applicable copyright notices, license texts, citations and acknowledgements for any source code or model assets that are reused or redistributed. See the `Lattice-AI/LICENSE` and `Lattice-AI/CITATION.cff` files for the notices included with the application source.

## Troubleshooting

### Model files are missing or appear as small text files

From the top-level repository directory, run:

```powershell
git lfs install
git lfs pull
```

Then rerun `SETUP.bat`. Do not run `git lfs pull` from inside the nested `Lattice-AI/` application directory; the tracked LFS assets belong to the top-level repository checkout.

### Python version check fails

Install Python 3.11.x and make sure the Python Launcher (`py`) is available in PowerShell.

### Node.js version check fails

Install Node.js 20.19+ or 22.12+ with npm, then reopen PowerShell and rerun setup.

### Port 8000 is already in use

Stop the other process using port 8000, then run `START.bat` again.

### Frontend opens but the backend is unavailable

Keep the server console open and inspect its error output. Check `http://127.0.0.1:8000/api/health` and review the environment/model-file check before retrying a design request.

---

**Lattice AI — from target mechanical properties to candidate 3D lattice designs, with physics-based verification.**
