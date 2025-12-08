import logging
from fastapi import FastAPI  # type: ignore
from fastapi.middleware.cors import CORSMiddleware  # type: ignore
from api.config import settings
from api.database import init_db
from api.routes import auth, users, kyc, ipfs, activities, elections, wallet, dashboard

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

app = FastAPI(
    title="Blockchain Voting System API",
    description="Backend API for Blockchain Decentralized Election System",
    version="1.0.0"
)

# Parse CORS origins
cors_origins = settings.CORS_ORIGINS
if isinstance(cors_origins, str):
    cors_origins = [origin.strip() for origin in cors_origins.split(",") if origin.strip()]
else:
    cors_origins = cors_origins if isinstance(cors_origins, list) else ["*"]

# Log CORS origins in development
logger = logging.getLogger(__name__)
logger.info(f"CORS origins configured: {cors_origins}")

# Add CORS middleware - MUST be added before routes
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,  # List of allowed origins
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allow_headers=["*"],
    expose_headers=["*"],
    max_age=3600,
)

@app.on_event("startup")
async def startup_event():
    init_db()


app.include_router(auth.router)
app.include_router(users.router)
app.include_router(kyc.router)
app.include_router(ipfs.router)
app.include_router(activities.router)
app.include_router(elections.router)
app.include_router(wallet.router)
app.include_router(dashboard.router)


@app.get("/")
def root():
    return {
        "message": "Blockchain Voting System API",
        "version": "1.0.0",
        "docs": "/docs"
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}