from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db
from app.routers import auth as auth_router
from app.routers import inventory as inventory_router
from app.routers import medicines as medicines_router
from app.routers import reservations as reservations_router
from app.routers import shops as shops_router
from app.routers import users as users_router

app = FastAPI(
    title="InstaMed API",
    description="Find medicines in nearby medical stores and send order requests to chemists.",
    version="1.0.0",
)

allowed_origins = [
    origin.strip().rstrip("/")
    for origin in settings.frontend_url.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(users_router.router)
app.include_router(shops_router.router)
app.include_router(medicines_router.router)
app.include_router(inventory_router.router)
app.include_router(reservations_router.router)


@app.get("/")
def read_root():
    return {
        "message": "InstaMed API is running",
        "docs": "/docs",
        "health": "/health",
        "db_health": "/health/db",
    }


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "instamed-api",
        "version": "1.0.0",
    }


@app.get("/health/db")
def db_health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        ext_rows = db.execute(
            text(
                "SELECT extname, extversion FROM pg_extension "
                "WHERE extname IN ('postgis', 'pg_trgm') ORDER BY extname"
            )
        ).fetchall()
        extensions = {row[0]: row[1] for row in ext_rows}
        table_rows = db.execute(
            text(
                "SELECT tablename FROM pg_tables "
                "WHERE schemaname = 'public' AND tablename != 'spatial_ref_sys' "
                "ORDER BY tablename"
            )
        ).fetchall()
        tables = [row[0] for row in table_rows]
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {exc}")

    return {
        "status": "ok",
        "extensions": extensions,
        "tables": tables,
    }
