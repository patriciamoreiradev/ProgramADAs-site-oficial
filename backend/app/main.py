import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database import SessionLocal
from app.routers import admin, auth, public
from app.seed import seed_initial_admins

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        with SessionLocal() as db:
            seed_initial_admins(db)
    except Exception as exc:  # pragma: no cover - startup diagnostics
        logger.warning("Não foi possível executar o seed inicial de admins no startup: %s", exc)
    yield


settings = get_settings()

app = FastAPI(
    title="ProgramADAs API",
    description=(
        "API REST oficial do projeto de extensão ProgramADAs "
        "(DECOM / Sistemas de Informação / Meninas Digitais)."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(public.router, prefix="/api")
app.include_router(auth.router, prefix="/api")
app.include_router(admin.router, prefix="/api")


@app.get("/", tags=["Info"])
def root() -> dict[str, str]:
    return {
        "project": "ProgramADAs API",
        "docs": "/docs",
        "health": "/api/health",
    }
