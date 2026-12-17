from collections import defaultdict
from typing import Dict, Set

from fastapi import WebSocket


class ConnectionManager:
    def __init__(self) -> None:
        self.merchant_sockets: Dict[int, Set[WebSocket]] = defaultdict(set)
        self.user_sockets: Dict[int, Set[WebSocket]] = defaultdict(set)

    async def connect_merchant(self, merchant_id: int, websocket: WebSocket) -> None:
        await websocket.accept()
        self.merchant_sockets[merchant_id].add(websocket)

    def disconnect_merchant(self, merchant_id: int, websocket: WebSocket) -> None:
        self.merchant_sockets[merchant_id].discard(websocket)
        if not self.merchant_sockets[merchant_id]:
            self.merchant_sockets.pop(merchant_id, None)

    async def send_to_merchant(self, merchant_id: int, payload: dict) -> None:
        sockets = list(self.merchant_sockets.get(merchant_id, set()))
        dead = []
        for ws in sockets:
            try:
                await ws.send_json(payload)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect_merchant(merchant_id, ws)

    async def connect_user(self, user_id: int, websocket: WebSocket) -> None:
        await websocket.accept()
        self.user_sockets[user_id].add(websocket)

    def disconnect_user(self, user_id: int, websocket: WebSocket) -> None:
        self.user_sockets[user_id].discard(websocket)
        if not self.user_sockets[user_id]:
            self.user_sockets.pop(user_id, None)

    async def send_to_user(self, user_id: int, payload: dict) -> None:
        sockets = list(self.user_sockets.get(user_id, set()))
        dead = []
        for ws in sockets:
            try:
                await ws.send_json(payload)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect_user(user_id, ws)


ws_manager = ConnectionManager()
