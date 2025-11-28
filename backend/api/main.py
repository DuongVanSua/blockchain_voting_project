"""Main FastAPI application."""
from fastapi import FastAPI  # type: ignore
from fastapi.middleware.cors import CORSMiddleware  # type: ignore
from api.config import settings
from api.database import init_db
from api.routes import auth, users, kyc

# Initialize FastAPI app
app = FastAPI(
    title="Blockchain Voting System API",
    description="Backend API for Blockchain Decentralized Election System",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS.split(",") if isinstance(settings.CORS_ORIGINS, str) else settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize database
@app.on_event("startup")
async def startup_event():
    """Initialize database on startup."""
    init_db()


# Include routers
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(kyc.router)


@app.get("/")
def root():
    """Root endpoint."""
    return {
        "message": "Blockchain Voting System API",
        "version": "1.0.0",
        "docs": "/docs"
    }


@app.get("/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}

