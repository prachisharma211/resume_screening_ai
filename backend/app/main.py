import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import Base, engine
from . import models  # noqa: F401 - ensures models are registered before create_all
from .routers import auth as auth_router
from .routers import jobs as jobs_router
from .routers import resumes as resumes_router
from .routers import screening as screening_router

logging.basicConfig(level=logging.INFO)

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Resume Screening AI API",
    description="AI-based resume screening, ranking, and automated HR screening backend, powered by an NLP pipeline.",
    version="1.0.0",
)

origins = [settings.FRONTEND_ORIGIN, "http://localhost:5173", "http://127.0.0.1:5173"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(jobs_router.router)
app.include_router(resumes_router.router)
app.include_router(screening_router.router)


@app.get("/api/health", tags=["System"])
def health_check():
    return {"status": "ok", "service": "resume-screening-ai-backend"}
