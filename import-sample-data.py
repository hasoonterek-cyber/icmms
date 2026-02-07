import asyncio
import csv
import uuid
from datetime import datetime, timedelta
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text

# مدل‌ها
from backend.app.models.site import Site
from backend.app.models.department import Department
from backend.app.models.unit import Unit
from backend.app.models.equipment import EquipmentCategory, Equipment
from backend.app.models.part import Part
from backend.app.models.user import User
from backend.app.core.security import get_password_hash

DATABASE_URL = "postgresql+asyncpg://icmms_user:icmms_pass_123@localhost:5432/icmms"

engine = create_async_engine(DATABASE_URL)
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

async def create_sample_data():
    """ایجاد داده‌های نمونه برای تست"""
    async with AsyncSessionLocal() as session:
        try:
            # 1. ایجاد سایت‌ها
            sites_data = [
                {"name": "مجتمع مس سرچشمه", "code": "SARCHASHME"},
                {"name": "مجتمع خاتون‌آباد", "code": "KHATUNABAD"},
                {"name": "مجتمع سونگون", "code": "SONGOON"}
            ]
            
            sites = []
            for site_data in sites_data:
                site = Site(
                    id=uuid.uuid4(),
                    name=site_data["name"],
                    code=site_data["code"],
                    location={"province": "کرمان", "city": "رفسنجان"},
                    settings={"timezone": "Asia/Tehran"}
                )
                sites.append(site)
                session.add(site)
            
            await session.flush()
            
            # 2. ایجاد دپارتمان‌ها
            departments_data = [
                {"site": sites[0], "name": "امور تحقیقات", "code": "RND"},
                {"site": sites[0], "name": "امور تولید", "code": "PROD"},
                {"site": sites[0], "name": "امور نگهداری", "code": "MAINT"},
                {"site": sites[1], "name": "امور تولید", "code": "PROD"},
                {"site": sites[2], "name": "امور فرآوری", "code": "PROC"}
            ]
            
            departments = []
            for dept_data in departments_data:
                dept = Department(
                    id=uuid.uuid4(),
                    site_id=dept_data["site"].id,
                    name=dept_data["name"],
                    code=dept_data["code"]
                )
                departments.append(dept)
                session.add(dept)
            
            await session.flush()
            
            # 3. ایجاد واحدها
            units_data = [
                {"dept": departments[2], "name": "تعمیرات مکانیک", "code": "MECH", "unit_type": "maintenance"},
                {"dept": departments[2], "name": "تعمیرات برق", "code": "ELEC", "unit_type": "maintenance"},
                {"dept": departments[2], "name": "ابزار دقیق", "code": "INST", "unit_type": "maintenance"},
                {"dept": departments[1], "name": "عملیات", "code": "OPS", "unit_type": "operations"},
                {"dept": departments[1], "name": "فرآیند", "code": "PROC", "unit_type": "process"},
                {"dept": departments[0], "name": "آزمایشگاه", "code": "LAB", "unit_type": "quality"}
            ]
            
            units = []
            for unit_data in units_data:
                unit = Unit(
                    id=uuid.uuid4(),
                    department_id=unit_data["dept"].id,
                    name=unit_data["name"],
                    code=unit_data["code"],
                    unit_type=unit_data["unit_type"],
                    chatbot_config={
                        "welcome_message": f"به ربات واحد {unit_data['name']} خوش آمدید",
                        "quick_replies": ["گزارش روزانه", "تیکت جدید", "PMها", "موجودی"]
                    }
                )
                units.append(unit)
                session.add(unit)
            
            await session.flush()
            
            # 4. ایجاد دسته‌بندی تجهیزات
            categories_data = [
                {"unit": units[0], "name": "پمپ‌ها", "code": "PUMPS"},
                {"unit": units[0], "name": "فن‌ها", "code": "FANS"},
                {"unit": units[0], "name": "مبدل‌ها", "code": "EXCHANGERS"},
                {"unit": units[1], "name": "الکتروموتورها", "code": "MOTORS"},
                {"unit": units[1], "name": "تابلوهای برق", "code": "PANELS"},
                {"unit": units[2], "name": "سنسورها", "code": "SENSORS"},
                {"unit": units[2], "name": "کنترلرها", "code": "CONTROLLERS"}
            ]
            
            categories = []
            for cat_data in categories_data:
                category = EquipmentCategory(
                    id=uuid.uuid4(),
                    unit_id=cat_data["unit"].id,
                    name=cat_data["name"],
                    code=cat_data["code"],
                    specifications_template={
                        "voltage": "V",
                        "current": "A",
                        "power": "kW",
                        "rpm": "rpm",
                        "pressure": "bar"
                    }
                )
                categories.append(category)
                session.add(category)
            
            await session.flush()
            
            # 5. ایجاد تجهیزات نمونه
            equipments_data = [
                {
                    "category": categories[0],
                    "name": "پمپ سانتریفیوژ اصلی",
                    "code": "PMP-001",
                    "model": "CPK-200",
                    "serial": "SN2023001",
                    "manufacturer": "KSB",
                    "health_score": 85,
                    "specifications": {
                        "flow_rate": "200 m³/h",
                        "head": "50 m",
                        "power": "45 kW",
                        "rpm": "2950"
                    }
                },
                {
                    "category": categories[0],
                    "name": "پمپ تغذیه بویلر",
                    "code": "PMP-002",
                    "model": "MTH-150",
                    "serial": "SN2023002",
                    "manufacturer": "Grundfos",
                    "health_score": 92,
                    "specifications": {
                        "flow_rate": "150 m³/h",
                        "head": "80 m",
                        "power": "55 kW",
                        "rpm": "2950"
                    }
                },
                {
                    "category": categories[3],
                    "name": "الکتروموتور اصلی آسیاب",
                    "code": "MTR-001",
                    "model": "M2AA-315",
                    "serial": "SN2023003",
                    "manufacturer": "Siemens",
                    "health_score": 78,
                    "specifications": {
                        "power": "160 kW",
                        "voltage": "400 V",
                        "current": "285 A",
                        "rpm": "1485"
                    }
                },
                {
                    "category": categories[5],
                    "name": "سنسور فشار خط ۱",
                    "code": "SEN-001",
                    "model": "PT-100",
                    "serial": "SN2023004",
                    "manufacturer": "Endress+Hauser",
                    "health_score": 95,
                    "specifications": {
                        "range": "0-10 bar",
                        "output": "4-20 mA",
                        "accuracy": "±0.1%"
                    }
                }
            ]
            
            for eq_data in equipments_data:
                equipment = Equipment(
                    id=uuid.uuid4(),
                    category_id=eq_data["category"].id,
                    name=eq_data["name"],
                    code=eq_data["code"],
                    model=eq_data["model"],
                    serial_number=eq_data["serial"],
                    manufacturer=eq_data["manufacturer"],
                    health_score=eq_data["health_score"],
                    specifications=eq_data["specifications"],
                    location={"building": "توربین‌خانه", "floor": "1", "coordinates": "A-12"},
                    status="operational",
                    installation_date=datetime.now() - timedelta(days=365*2)
                )
                session.add(equipment)
            
            # 6. ایجاد قطعات نمونه
            parts_data = [
                {
                    "sku": "BRG-6208",
                    "name": "بلبرینگ 6208",
                    "part_type": "bearing",
                    "manufacturer": "SKF",
                    "current_stock": 12,
                    "min_stock": 5,
                    "reorder_point": 10,
                    "unit_price": 45.50
                },
                {
                    "sku": "SFT-40",
                    "name": "شفت 40mm",
                    "part_type": "shaft",
                    "manufacturer": "Local",
                    "current_stock": 3,
                    "min_stock": 2,
                    "reorder_point": 4,
                    "unit_price": 120.00
                },
                {
                    "sku": "SEAL-M48",
                    "name": "کاسه نمد M48",
                    "part_type": "seal",
                    "manufacturer": "John Crane",
                    "current_stock": 8,
                    "min_stock": 10,
                    "reorder_point": 15,
                    "unit_price": 25.75
                },
                {
                    "sku": "BELT-B85",
                    "name": "تسمه B85",
                    "part_type": "belt",
                    "manufacturer": "Gates",
                    "current_stock": 5,
                    "min_stock": 4,
                    "reorder_point": 8,
                    "unit_price": 18.90
                }
            ]
            
            for part_data in parts_data:
                part = Part(
                    id=uuid.uuid4(),
                    sku=part_data["sku"],
                    name=part_data["name"],
                    part_type=part_data["part_type"],
                    manufacturer=part_data["manufacturer"],
                    current_stock=part_data["current_stock"],
                    min_stock=part_data["min_stock"],
                    reorder_point=part_data["reorder_point"],
                    unit_price=part_data["unit_price"],
                    lead_time_days=7
                )
                session.add(part)
            
            # 7. ایجاد کاربران نمونه
            users_data = [
                {
                    "personnel_no": "SUPER001",
                    "first_name": "مدیر",
                    "last_name": "سیستم",
                    "email": "superadmin@icmms.local",
                    "role": "SuperAdmin",
                    "password": "Admin@123456"
                },
                {
                    "personnel_no": "SITE001",
                    "first_name": "علیرضا",
                    "last_name": "محمدی",
                    "email": "siteadmin@icmms.local",
                    "role": "SiteAdmin",
                    "department_id": departments[0].id,
                    "password": "Site@123456"
                },
                {
                    "personnel_no": "TECH001",
                    "first_name": "حمید",
                    "last_name": "کریمی",
                    "email": "technician@icmms.local",
                    "role": "Technician",
                    "department_id": departments[2].id,
                    "unit_id": units[0].id,
                    "password": "Tech@123456"
                },
                {
                    "personnel_no": "ENG001",
                    "first_name": "مریم",
                    "last_name": "احمدی",
                    "email": "engineer@icmms.local",
                    "role": "Engineer",
                    "department_id": departments[2].id,
                    "password": "Eng@123456"
                },
                {
                    "personnel_no": "WH001",
                    "first_name": "رضا",
                    "last_name": "حسینی",
                    "email": "warehouse@icmms.local",
                    "role": "Warehouse",
                    "department_id": departments[2].id,
                    "password": "Wh@123456"
                }
            ]
            
            for user_data in users_data:
                user = User(
                    id=uuid.uuid4(),
                    personnel_no=user_data["personnel_no"],
                    first_name=user_data["first_name"],
                    last_name=user_data["last_name"],
                    email=user_data["email"],
                    role=user_data["role"],
                    department_id=user_data.get("department_id"),
                    unit_id=user_data.get("unit_id"),
                    password_hash=get_password_hash(user_data["password"]),
                    is_active=True
                )
                session.add(user)
            
            await session.commit()
            print("✅ داده‌های نمونه با موفقیت ایجاد شدند!")
            
        except Exception as e:
            await session.rollback()
            print(f"❌ خطا در ایجاد داده‌های نمونه: {e}")
            raise

async def main():
    """تابع اصلی"""
    print("🚀 شروع ایجاد داده‌های نمونه برای iCMMS...")
    await create_sample_data()
    print("🎉 عملیات با موفقیت завер شد!")

if __name__ == "__main__":
    asyncio.run(main())