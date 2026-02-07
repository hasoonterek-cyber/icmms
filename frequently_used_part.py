from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from app.core.database import Base

class FrequentlyUsedPart(Base):
    __tablename__ = "frequently_used_parts"

    id = Column(Integer, primary_key=True, index=True)
    part_name = Column(String, index=True)
    equipment_id = Column(Integer, ForeignKey("equipments.id"))
    change_type = Column(String)  # تعمیر، تعویض، ...
    change_date = Column(DateTime)
    user_id = Column(Integer, ForeignKey("users.id"))
    report_id = Column(Integer, ForeignKey("reports.id"))
    created_at = Column(DateTime, default=datetime.utcnow)