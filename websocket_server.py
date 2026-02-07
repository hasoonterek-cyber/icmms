# websocket_server.py
import asyncio
import json
import logging
from typing import Dict, Set
from fastapi import WebSocket
from datetime import datetime

logger = logging.getLogger(__name__)

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, Set[WebSocket]] = {
            "admin": set(),
            "supervisor": set(),
            "technician": set(),
            "all": set()
        }
        self.user_connections: Dict[str, WebSocket] = {}

    async def connect(self, websocket: WebSocket, user_id: str, user_role: str):
        await websocket.accept()
        self.active_connections[user_role].add(websocket)
        self.active_connections["all"].add(websocket)
        self.user_connections[user_id] = websocket
        logger.info(f"User {user_id} connected as {user_role}")

    def disconnect(self, websocket: WebSocket, user_id: str, user_role: str):
        self.active_connections[user_role].discard(websocket)
        self.active_connections["all"].discard(websocket)
        if user_id in self.user_connections:
            del self.user_connections[user_id]
        logger.info(f"User {user_id} disconnected")

    async def broadcast(self, message: dict, user_role: str = "all"):
        """ارسال پیام به همه کاربران با نقش خاص"""
        connections = self.active_connections[user_role]
        disconnected = []
        
        for connection in connections:
            try:
                await connection.send_json(message)
            except Exception as e:
                logger.error(f"Error sending to connection: {e}")
                disconnected.append(connection)
        
        for connection in disconnected:
            connection.close()
            self.active_connections[user_role].discard(connection)
            self.active_connections["all"].discard(connection)

    async def send_personal_message(self, message: dict, user_id: str):
        """ارسال پیام به کاربر خاص"""
        if user_id in self.user_connections:
            try:
                await self.user_connections[user_id].send_json(message)
            except Exception as e:
                logger.error(f"Error sending to user {user_id}: {e}")

manager = ConnectionManager()

# توابع broadcast برای رویدادهای مختلف
async def broadcast_user_created(user_data: dict):
    """هنگام ایجاد کاربر جدید"""
    await manager.broadcast({
        "type": "user_created",
        "message": "کاربر جدید اضافه شد",
        "data": user_data,
        "timestamp": datetime.now().isoformat()
    }, "all")

async def broadcast_equipment_created(equipment_data: dict):
    """هنگام ایجاد تجهیز جدید"""
    await manager.broadcast({
        "type": "equipment_created",
        "message": "تجهیز جدید اضافه شد",
        "data": equipment_data,
        "timestamp": datetime.now().isoformat()
    }, "all")

async def broadcast_report_created(report_data: dict):
    """هنگام ایجاد گزارش جدید"""
    await manager.broadcast({
        "type": "report_created",
        "message": "گزارش جدید ثبت شد",
        "data": report_data,
        "timestamp": datetime.now().isoformat()
    }, "all")

async def broadcast_specialty_changed(user_id: str, new_specialty: str):
    """هنگام تغییر گرایش کاربر"""
    await manager.broadcast({
        "type": "specialty_changed",
        "message": "گرایش کاربر تغییر کرد",
        "user_id": user_id,
        "new_specialty": new_specialty,
        "timestamp": datetime.now().isoformat()
    }, "admin")