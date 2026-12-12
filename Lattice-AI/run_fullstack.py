from pathlib import Path
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException
from server.app import app

ROOT = Path(__file__).resolve().parent
FRONTEND_DIST = ROOT / "lattice-web" / "dist"
if not FRONTEND_DIST.is_dir():
    raise RuntimeError(
        f"Frontend build not found at {FRONTEND_DIST}. Run SETUP.bat again."
    )


class SPAStaticFiles(StaticFiles):
    """Serve static files, falling back to index.html for client-side SPA routes."""

    @staticmethod
    def _is_api_path(path: str, scope) -> bool:
        raw_path = scope.get("path", "")
        norm = path.replace("\\", "/").lstrip("/")
        return raw_path.startswith("/api/") or raw_path == "/api" or norm == "api" or norm.startswith("api/")

    async def get_response(self, path: str, scope):
        try:
            response = await super().get_response(path, scope)
        except StarletteHTTPException as ex:
            if ex.status_code == 404 and not self._is_api_path(path, scope):
                index_path = FRONTEND_DIST / "index.html"
                if index_path.is_file():
                    return FileResponse(index_path)
            raise ex
        if response.status_code == 404 and not self._is_api_path(path, scope):
            index_path = FRONTEND_DIST / "index.html"
            if index_path.is_file():
                return FileResponse(index_path)
        return response


# Keep the original backend API routes. Mount the built React frontend last,
# so the browser UI and API are served by this same FastAPI process.
app.mount("/", SPAStaticFiles(directory=str(FRONTEND_DIST), html=True), name="frontend")
