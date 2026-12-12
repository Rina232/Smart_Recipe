"""Smart Recipe backend API."""
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import init_db
from app.routers import admin, auth, chats, frontend_auth, frontend_chats, frontend_messages, frontend_guest, frontend_admin


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="Smart Recipe API",
    description="API для авторизации, чатов, административных данных и RAG-интеграции",
    version="1.0.0",
    lifespan=lifespan,
)
origins = os.getenv(
    "SMART_RECIPE_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173"
).split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in origins if origin.strip()],
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(auth.router)
app.include_router(frontend_auth.router)
app.include_router(frontend_chats.router)
app.include_router(frontend_messages.router)
app.include_router(frontend_guest.router)
app.include_router(frontend_admin.router)
app.include_router(chats.router)
app.include_router(admin.router)


@app.get("/health", tags=["System"])
def health():
    return {"status": "ok"}
