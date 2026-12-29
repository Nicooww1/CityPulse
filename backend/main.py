from routers.places import router as places_router
from fastapi import FastAPI
from routers.users import router as users_router
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="CityPulse API",
    description="Backend API for CityPulse",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def root():
    return {
        "message": "Welcome to CityPulse API",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }


app.include_router(users_router)
app.include_router(places_router)