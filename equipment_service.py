from typing import List, Optional
import uuid
from datetime import datetime

class EquipmentService:
    """سرویس مدیریت تجهیزات"""
    
    def __init__(self):
        self.equipments = []
    
    def get_all_equipments(self) -> List[dict]:
        """دریافت همه تجهیزات"""
        return [
            {
                "id": str(uuid.uuid4()),
                "code": f"EQ-{i:03d}",
                "name": f"تجهیز نمونه {i}",
                "status": "active",
                "health_score": 85 + i,
                "location": f"محل {i}",
                "last_maintenance": "2023-11-01"
            }
            for i in range(1, 11)
        ]
    
    def get_equipment_by_id(self, equipment_id: str) -> Optional[dict]:
        """دریافت تجهیز بر اساس ID"""
        for eq in self.get_all_equipments():
            if eq["id"] == equipment_id:
                return eq
        return None
    
    def create_equipment(self, equipment_data: dict) -> dict:
        """ایجاد تجهیز جدید"""
        new_equipment = {
            "id": str(uuid.uuid4()),
            **equipment_data,
            "created_at": datetime.now().isoformat(),
            "updated_at": datetime.now().isoformat()
        }
        return new_equipment
    
    def update_health_score(self, equipment_id: str, score: int) -> dict:
        """به‌روزرسانی health score"""
        equipment = self.get_equipment_by_id(equipment_id)
        if equipment:
            equipment["health_score"] = score
            equipment["updated_at"] = datetime.now().isoformat()
        return equipment