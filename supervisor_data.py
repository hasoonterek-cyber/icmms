from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from app.core.database import Base

class SupervisorDataSheet(Base):
    __tablename__ = "supervisor_data_sheets"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    data = Column(Text)  # JSON ذخیره شود
    supervisor_id = Column(Integer, ForeignKey("users.id"))
    unit_id = Column(Integer, ForeignKey("units.id"))
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)