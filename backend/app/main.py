from contextlib import asynccontextmanager

from fastapi import FastAPI, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.auth import decode_token
from app.config import UPLOAD_DIR
from app.database import Base, SessionLocal, engine
from app.models import Merchant, User
from app.routers import admin, auth, candidate, jobs, merchant, notifications, payments
from app.ws import ws_manager


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="BizBridge API",
    description="Unified small-business platform: Job & Internship Board + Real-Time QR Payments",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

app.include_router(auth.router)
app.include_router(candidate.router)
app.include_router(jobs.router)
app.include_router(merchant.router)
app.include_router(payments.router)
app.include_router(notifications.router)
app.include_router(admin.router)


def _authenticate_ws(token: str, expected_role: str):
    if not token:
        return None
    try:
        payload = decode_token(token)
    except Exception:
        return None
    user_id = payload.get("sub")
    if not user_id:
        return None
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.user_id == int(user_id)).first()
        if not user or not user.is_active or user.role != expected_role:
            return None
        merchant_id = None
        if expected_role == "merchant":
            m = db.query(Merchant).filter(Merchant.user_id == user.user_id).first()
            if not m:
                return None
            merchant_id = m.merchant_id
        return {"user_id": user.user_id, "merchant_id": merchant_id}
    finally:
        db.close()


@app.websocket("/ws/merchant")
async def ws_merchant(websocket: WebSocket, token: str = Query("")):
    ctx = _authenticate_ws(token, "merchant")
    if not ctx:
        await websocket.close(code=4401)
        return
    merchant_id = ctx["merchant_id"]
    await ws_manager.connect_merchant(merchant_id, websocket)
    try:
        await websocket.send_json({"type": "connected", "merchant_id": merchant_id})
        while True:
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_json({"type": "pong"})
    except WebSocketDisconnect:
        ws_manager.disconnect_merchant(merchant_id, websocket)


@app.websocket("/ws/candidate")
async def ws_candidate(websocket: WebSocket, token: str = Query("")):
    ctx = _authenticate_ws(token, "candidate")
    if not ctx:
        await websocket.close(code=4401)
        return
    user_id = ctx["user_id"]
    await ws_manager.connect_user(user_id, websocket)
    try:
        await websocket.send_json({"type": "connected", "user_id": user_id})
        while True:
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_json({"type": "pong"})
    except WebSocketDisconnect:
        ws_manager.disconnect_user(user_id, websocket)


@app.get("/health")
def health():
    return {"status": "ok", "service": "BizBridge API"}
