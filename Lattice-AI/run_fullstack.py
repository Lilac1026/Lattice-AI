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
