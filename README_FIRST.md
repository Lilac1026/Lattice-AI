<!-- # LatticeAI

**AI-assisted inverse design of 3D lattice structures, with mechanical properties checked by a physics-based solver.**

LatticeAI is a research and engineering prototype for exploring lightweight truss-lattice designs against user-defined mechanical targets. Instead of relying on a neural-network prediction alone, the design workflow uses a learned latent representation to guide candidate generation and then evaluates candidates with a beam-based physics solver before ranking them.

This GitHub repository also contains the Windows setup and launch scripts used to prepare and run the integrated application. The application source, trained model files, and bundled frontend are managed in the `Lattice-AI/` project directory by the setup process.

## What LatticeAI does

A user specifies a target design and LatticeAI searches for lattice geometries whose mechanical behaviour is close to that target. The current backend exposes **Ti-6Al-4V (Ti64)** as its supported material, with the following material properties:

| Material property | Current value |
| --- | ---: |
| Elastic modulus | 114 GPa |
| Yield strength | 880 MPa |
| Solid density | 4.43 g/cm³ |

The design workflow considers directional stiffness, strength, relative density, and estimated mass. A candidate is not treated as a successful match just because the neural predictor estimates that it meets the target: the physics solver must verify its properties.

## Key capabilities

- **Target-driven lattice design:** Search for 3D truss-lattice candidates using requested stiffness, strength, and relative-density targets.
- **Learned property prediction:** Use a density-aware neural predictor to estimate mechanical properties from a 48-dimensional latent lattice representation.
- **Inverse search and refinement:** Rank stored latent codes, steer promising candidates with gradient-based optimisation, and decode the resulting codes into lattice geometries.
- **Physics-based verification:** Re-evaluate candidate lattices with the beam-based lattice solver. The verified results—not predictions alone—determine whether a candidate meets the requested tolerance.
- **Progress-aware design jobs:** Run longer searches as background jobs, expose progress through the API, stream job updates with Server-Sent Events, and allow jobs to be cancelled.
- **Dig Deeper refinement:** Continue an existing search using strong candidates from earlier rounds as starting points for further exploration. The service tracks round history and whether later rounds improve the best match error.
- **3D web experience:** Use the bundled React and Three.js-based frontend to work with the lattice-design application.
- **LatticeAI Assistant:** Ask questions about the platform and lattice-design workflow. Without a configured external model key, the backend provides a limited domain-knowledge fallback; live LLM responses require provider credentials.

## How the design pipeline works

1. **Validate the request.** The API checks the material, target plausibility, weight constraints, and whether the requested properties are inside or near the range covered by the available dataset.
2. **Find promising starting points.** The search evaluates stored lattice codes with the trained property predictor. The model represents each lattice with a 48-value latent code.
3. **Steer candidates toward the target.** Gradient-based optimisation adjusts promising latent codes and density so their predicted properties move closer to the requested values.
4. **Decode the lattice.** The variational autoencoder (VAE) decodes the optimised latent representation into a 3D truss-lattice structure.
5. **Verify with the solver.** The beam-based physics solver evaluates the decoded structure's mechanical behaviour. Solver-verified values are used for final candidate evaluation and ranking.
6. **Refine when needed.** The adaptive search can expand its candidate pool, and **Dig Deeper** can start additional rounds from the best candidates found so far.

The documented search strategy uses progressively larger candidate rounds (100, 300, and 1,000 starting candidates). The search can stop when a match is found, when improvements become small, or when its configured time budget is reached.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Backend API | Python 3.11, FastAPI, Pydantic, Uvicorn |
| Machine learning | PyTorch 2.1.2, variational autoencoder (VAE), neural property predictor, NumPy, SciPy |
| Physics and geometry | Lattice beam solver, Trimesh, Shapely |
| Frontend | React 19, TypeScript, Vite 8 |
| 3D visualisation | Three.js, React Three Fiber, Drei |
| Frontend data and UI | TanStack Query, Axios, Tailwind CSS, Radix UI |
| API progress updates | Server-Sent Events (SSE) |

## Repository layout

The top-level repository provides the Windows bootstrap and launcher. The application project is organised inside `Lattice-AI/`.

```text
Lattice-AI-Repository/
├── Lattice-AI/                 # Application project checkout
│   ├── core/                   # Search, solver, reachability and geometry integration
│   ├── server/                 # FastAPI routes, job handling and services
│   ├── lattice-web/             # Bundled React + TypeScript + Three.js frontend
│   ├── models/                 # VAE and model definitions
│   ├── fwdTrain/               # Forward-model training and evaluation code
│   ├── invOpt/                 # Inverse optimisation code
│   ├── dataGeneration/         # Lattice data-generation utilities
│   ├── data/                   # Supporting data
│   ├── strength-labels/        # Physics solver and strength-label utilities
│   ├── scripts/                # Environment checks and project utilities
│   ├── tests/                  # Automated tests
│   ├── docs/                   # Technical design and build documentation
│   ├── demo/                   # Stored demonstration cases
│   ├── mock/                   # Stored outputs for mock workflows
│   ├── q1.pt                   # Trained property predictor (Git LFS asset)
│   ├── encoded_codes.npz       # Stored latent lattice codes (Git LFS asset)
│   └── requirements.txt
├── SETUP.bat                   # One-time Windows setup entry point
├── setup.ps1                   # Dependency, model and frontend setup
├── START.bat                   # Application launch entry point
├── start.ps1                   # Starts the integrated local application
├── README_FIRST.md             # Original quick-start notes
├── CONTENTS.txt                # Package contents notes
└── sample_femoral_stem.stl     # Sample STL mesh
```

> The setup scripts use the application repository [`rudraPratapSing-H/latticeGeneratorAi`](https://github.com/rudraPratapSing-H/latticeGeneratorAi) as the source for the ML backend and its bundled `lattice-web` frontend. They do not download or substitute the separately maintained frontend or the separate simulated-prediction backend described in the original bootstrap notes.

## Getting started (Windows)

The supplied `.bat` and PowerShell scripts are intended for a local Windows environment.

### Prerequisites

Install the following before running setup:

- **Git for Windows**
- **Git LFS** — required for the trained model weights and stored latent-code assets
- **Python 3.11.x**, including the Python Launcher (`py`)
- **Node.js 20.19+ or 22.12+** (or a newer supported major version), with npm
- A working internet connection for the first-time checkout and dependency installation
- An NVIDIA GPU with a working CUDA 12.1-compatible setup is optional; CPU execution is supported but can be slower

Visual Studio Code is optional.

### 1. Prepare the project

Download or extract this repository into a normal writable folder, for example `D:\LatticeAI`. Avoid placing it inside a protected Windows system directory.

### 2. Run the one-time setup

Double-click:

```text
SETUP.bat
```

The setup script checks the required tools, initialises Git LFS, obtains the application source, installs the Python dependencies, installs the appropriate PyTorch build, installs the bundled frontend dependencies, builds the frontend, and runs the repository's environment/model-file checker when available.

The setup selects **PyTorch 2.1.2 with CUDA 12.1 support** when it detects a working NVIDIA GPU through `nvidia-smi`. Otherwise, it installs the CPU build. CPU inference is supported, but model loading and searches may take longer.

### 3. Start LatticeAI

After setup completes, double-click:

```text
START.bat
```

The launcher starts the FastAPI backend, waits for its health endpoint, and opens the integrated application in your browser. The bundled frontend is served by the same local FastAPI process.

### Local addresses

| Service | URL |
| --- | --- |
| LatticeAI application | http://127.0.0.1:8000 |
| FastAPI interactive documentation | http://127.0.0.1:8000/docs |
| Backend health check | http://127.0.0.1:8000/api/health |

Keep the server console open while using the application. To stop the server, press **Ctrl+C** in that console window.

### Important setup notes

- The setup downloads large model assets through Git LFS. If a model file appears to be a very small text pointer rather than a real model/data file, run `git lfs pull` from inside the application checkout and rerun the environment check.
- The setup script reuses an existing `Lattice-AI/` folder only when it is a valid Git checkout. If that folder exists but is not a Git repository, the script stops rather than overwriting it; rename or move the conflicting folder before running setup again.
- The default launcher forces real-model mode (`MOCK=false`). It does not silently replace the ML engine with random or browser-only mock predictions.
- The setup writes the frontend configuration with `VITE_USE_MOCK=false` and `VITE_ENABLE_IMPLANT=false`.
- Port `8000` must be available. If another application is already using it, stop that process before starting LatticeAI.

## AI Assistant configuration (optional)

The backend includes a domain-aware LatticeAI Assistant. It can return a built-in knowledge-base response when no external model is configured. To enable live responses, provide an API key in the environment inherited by the backend process.

Supported provider settings:

| Variable | Purpose |
| --- | --- |
| `AI_API_KEY` | API key for the selected provider |
| `AI_PROVIDER` | `gemini`, `openai`, or `anthropic` |
| `AI_MODEL` | Optional model name override |

For example, in PowerShell before launching the application:

```powershell
$env:AI_PROVIDER = "gemini"
$env:AI_API_KEY = "your-api-key"
$env:AI_MODEL = "gemini-1.5-flash"
```

Do not commit API keys or other secrets to the repository.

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

For request schemas and the complete interactive endpoint list, open the local Swagger UI at `http://127.0.0.1:8000/docs` after the server starts.

## Experimental implant-related modules

The application source also contains STL-based implant geometry and zone workflows, along with a Bone Implant Studio service. However, the supplied Windows setup explicitly sets `VITE_ENABLE_IMPLANT=false`, so the implant UI is **disabled in the default packaged setup**.

These modules should be treated as research and design-prototyping code only. The upstream project documentation identifies bone/load and safety-factor values as placeholders and explicitly states that the software is **not** a certified medical device or a source of clinical or patient-specific biomechanical validation. The included `sample_femoral_stem.stl` is a sample mesh asset, not a validated implant design.

## Research background and attribution

The lattice representation and generative-model foundation are based on the research work:

**Zheng, L., Karapiperis, K., Kumar, S., & Kochmann, D. M. (2023).** *Unifying the design space and optimizing linear and nonlinear truss metamaterials by generative modeling.* Nature Communications, 14, 7563.

- Research paper: https://www.nature.com/articles/s41467-023-42068-x
- Original research code: https://github.com/li-zhengz/UnifyingTrussDesignSpace
- Application/ML source repository used by the setup scripts: https://github.com/rudraPratapSing-H/latticeGeneratorAi

See the source checkout's `CITATION.cff` and `LICENSE` files for the applicable citation and licensing information. Please retain the original research attribution when using or redistributing the underlying code or models.

## Current scope and limitations

- The main design API currently exposes Ti-6Al-4V as its supported material; do not assume other materials are calibrated or available.
- Predicted properties are used to guide search. Final match status depends on physics-solver verification.
- Mass is an estimate based on material density and part volume.
- Real-model performance depends on the downloaded model assets and available hardware. CPU inference can be substantially slower than GPU inference.
- The implant-related workflow is experimental, disabled in the default launcher configuration, and not intended for clinical use.

---

**LatticeAI — from target mechanical properties to candidate lattice designs, with physics-based verification.** -->

Lattice AI — Source-Included Windows Setup
This repository contains the application source code inside the Lattice-AI/ directory. The Windows setup script uses that bundled source directly; it does not clone a separate application repository.
What is included
- FastAPI backend and application services
- React + Vite frontend bundled in Lattice-AI/lattice-web/
- Lattice-generation, ML inference, optimization and verification code
- Model weights and data assets tracked with this repository's Git LFS configuration
- Windows setup and launch scripts
Prerequisites
Install these before setup:
1. Git for Windows: https://git-scm.com/download/win
2. Git LFS: https://git-lfs.com/
3. Python 3.11.x, including the Python Launcher (py): https://www.python.org/downloads/
4. Node.js 20.19+ or 22.12+: https://nodejs.org/
A working internet connection is required during first-time setup to retrieve this repository's Git LFS assets and install Python/Node dependencies.
First-time setup
Clone the repository with Git; do not use GitHub's Download ZIP option. The setup script uses the top-level Git checkout to retrieve this repository's own LFS objects.
git clone https://github.com/Lilac1026/Lattice-AI.git
cd Lattice-AI
git lfs install
git lfs pull
Then double-click SETUP.bat.

The setup script will:
1. Check Git, Git LFS, Python 3.11 and Node.js.
2. Fetch Git LFS objects from this repository's own remote.
3. Verify that the backend, frontend, model and data files are present.
4. Create the Python virtual environment and install the backend dependencies.
5. Install the appropriate PyTorch build (CUDA 12.1 when a working NVIDIA GPU is detected; otherwise CPU-only PyTorch).
6. Install frontend dependencies and build the React application.
7. Run the environment checker and stop with an error if real model assets are missing or still Git LFS pointers.
Run the application
After setup completes, double-click START.bat.
- Application: http://127.0.0.1:8000
- FastAPI documentation: http://127.0.0.1:8000/docs
- Health endpoint: http://127.0.0.1:8000/api/health
The server runs in a separate console window. Keep that window open while using the application. Press Ctrl+C in the server window to stop it.
Real-model mode and limitations
The setup configures VITE_USE_MOCK=false, and the start script forces MOCK=false. The setup also checks required model files rather than silently treating Git LFS pointer text files as model weights. A successful environment check confirms that the required files are present; it does not by itself prove every model prediction or solver result is scientifically validated.

The default setup sets VITE_ENABLE_IMPLANT=false. The implant UI therefore remains disabled in this setup configuration. CPU-only execution is supported, but inference can be slower than on a compatible NVIDIA GPU.
Source attribution and license
The application source includes its own Lattice-AI/LICENSE file and citation materials. Preserve the relevant copyright notices, license text and upstream acknowledgements when modifying or redistributing source files. Removing a setup-time repository clone removes that runtime/setup dependency; it does not remove source attribution or license obligations.
Troubleshooting
- Git LFS pointer or missing model warning: From the top-level repository directory, run git lfs install followed by git lfs pull, then rerun SETUP.bat.
- Python version error: Install Python 3.11.x and ensure the py launcher is available.
- Node version error: Install Node.js 20.19+ or 22.12+.
- Port 8000 already in use: Stop the other process using port 8000 before launching the app.