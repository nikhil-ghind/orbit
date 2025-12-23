from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.controllers import (
    auth_controller,
    tasks_controller,
    habits_controller,
    lists_controller,
    notes_controller,
    settings_controller,
    sync_controller
)

# Create FastAPI app
app = FastAPI(
    title="Orbit API",
    description="Backend API for Orbit productivity app",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth_controller.router)
app.include_router(tasks_controller.router)
app.include_router(habits_controller.router)
app.include_router(lists_controller.router)
app.include_router(notes_controller.router)
app.include_router(settings_controller.router)
app.include_router(sync_controller.router)


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "message": "Orbit API",
        "version": "1.0.0",
        "status": "running"
    }


@app.get("/health")
async def health():
    """Health check endpoint."""
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
