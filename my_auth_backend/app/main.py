import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.db.session import engine, Base
from app.api.auth import router as auth_router

Base.metadata.create_all(bind=engine)

if not os.path.exists("uploads"):
    os.makedirs("uploads")

app = FastAPI(title="My Auth Project")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth_router)

if __name__ == "__main__":
    import uvicorn
    print("\n--- СЕРВЕР ЗАПУСКАЕТСЯ: http://127.0.0.1:8001 ---")
    uvicorn.run("app.main:app", host="127.0.0.1", port=8001, reload=True)
