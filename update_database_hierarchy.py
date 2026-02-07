"""
اسکریپت برای اضافه کردن جدول سطوح سازمانی
"""
import sqlite3
import os

def add_hierarchy_table():
    """اضافه کردن جدول سطوح سازمانی"""
    DB_PATH = "icmms.db"
    
    if not os.path.exists(DB_PATH):
        print("❌ پایگاه داده یافت نشد. ابتدا database.py را اجرا کنید.")
        return
    
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    try:
        print("🔧 اضافه کردن جدول سطوح سازمانی...")
        
        # جدول سلسله مراتب شرکت مس
        cursor.execute('''
        CREATE TABLE IF NOT EXISTS company_hierarchy (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            level_code TEXT UNIQUE NOT NULL,
            level_name TEXT NOT NULL,
            level_order INTEGER NOT NULL,
            parent_level_code TEXT,
            department TEXT,
            can_have_children BOOLEAN DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        ''')
        
        # داده‌های سطوح سازمانی شرکت مس
        hierarchy_levels = [
            # مدیریت مجتمع
            ('PLANT_MANAGER', 'مدیر مجتمع', 1, None, 'مدیریت', 1),
            
            # مدیران
            ('SMELTING_MANAGER', 'مدیر ذوب', 2, 'PLANT_MANAGER', 'ذوب', 1),
            ('LEACHING_MANAGER', 'مدیر لیچینگ', 2, 'PLANT_MANAGER', 'لیچینگ', 1),
            ('ACID_OXYGEN_MANAGER', 'مدیر اسید و اکسیژن', 2, 'PLANT_MANAGER', 'اسید و اکسیژن', 1),
            ('REFINERY_MANAGER', 'مدیر پالایشگاه', 2, 'PLANT_MANAGER', 'پالایشگاه', 1),
            ('MINING_MANAGER', 'مدیر معدن', 2, 'PLANT_MANAGER', 'معدن', 1),
            ('TRAINING_MANAGER', 'مدیر آموزش', 2, 'PLANT_MANAGER', 'آموزش', 1),
            
            # رؤسا - ذوب
            ('SMELTING_OPS_HEAD', 'رئیس عملیات ذوب', 3, 'SMELTING_MANAGER', 'ذوب', 1),
            ('SMELTING_MAINT_HEAD', 'رئیس تعمیرات ذوب', 3, 'SMELTING_MANAGER', 'ذوب', 1),
            ('SMELTING_PROCESS_HEAD', 'رئیس فرایند ذوب', 3, 'SMELTING_MANAGER', 'ذوب', 1),
            
            # سرپرستان
            ('SMELTING_MECHANIC_SUPERVISOR', 'سرپرست مکانیک ذوب', 4, 'SMELTING_OPS_HEAD', 'ذوب', 1),
            ('SMELTING_ELECTRICAL_SUPERVISOR', 'سرپرست برق ذوب', 4, 'SMELTING_OPS_HEAD', 'ذوب', 1),
            ('SMELTING_INSTRUMENTATION_SUPERVISOR', 'سرپرست ابزار دقیق ذوب', 4, 'SMELTING_OPS_HEAD', 'ذوب', 1),
            
            # پرسنل
            ('SHIFT_RESPONSIBLE', 'مسئول شیفت', 5, 'SMELTING_MECHANIC_SUPERVISOR', 'ذوب', 0),
            ('SHIFT_TECHNICIAN', 'تکنسین شیفت', 5, 'SMELTING_MECHANIC_SUPERVISOR', 'ذوب', 0),
            ('MASTER_CRAFTSMAN', 'استادکار', 5, 'SMELTING_MECHANIC_SUPERVISOR', 'ذوب', 0),
            ('OPERATOR', 'اپراتور', 5, 'SMELTING_MECHANIC_SUPERVISOR', 'ذوب', 0),
            
            # رؤسا - معدن
            ('MINING_EXTRACTION_HEAD', 'رئیس استخراج', 3, 'MINING_MANAGER', 'معدن', 1),
            ('MINING_DRILLING_HEAD', 'رئیس حفاری و انفجار', 3, 'MINING_MANAGER', 'معدن', 1),
            ('MINING_MAINT_HEAD', 'رئیس تعمیرات ماشین‌آلات', 3, 'MINING_MANAGER', 'معدن', 1),
        ]
        
        cursor.executemany('''
        INSERT OR IGNORE INTO company_hierarchy 
        (level_code, level_name, level_order, parent_level_code, department, can_have_children)
        VALUES (?, ?, ?, ?, ?, ?)
        ''', hierarchy_levels)
        
        # جدول نقشه‌برداری سطح‌ها به نقش‌های سیستم
        cursor.execute('''
        CREATE TABLE IF NOT EXISTS hierarchy_role_mapping (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            level_code TEXT NOT NULL,
            system_role TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(level_code, system_role)
        )
        ''')
        
        # نقشه‌برداری پیش‌فرض
        role_mappings = [
            ('PLANT_MANAGER', 'admin'),
            ('SMELTING_MANAGER', 'admin'),
            ('MINING_MANAGER', 'admin'),
            
            ('SMELTING_OPS_HEAD', 'supervisor'),
            ('SMELTING_MAINT_HEAD', 'supervisor'),
            ('SMELTING_PROCESS_HEAD', 'supervisor'),
            ('MINING_EXTRACTION_HEAD', 'supervisor'),
            ('MINING_DRILLING_HEAD', 'supervisor'),
            ('MINING_MAINT_HEAD', 'supervisor'),
            
            ('SMELTING_MECHANIC_SUPERVISOR', 'supervisor'),
            ('SMELTING_ELECTRICAL_SUPERVISOR', 'supervisor'),
            ('SMELTING_INSTRUMENTATION_SUPERVISOR', 'supervisor'),
            
            ('SHIFT_RESPONSIBLE', 'technician'),
            ('SHIFT_TECHNICIAN', 'technician'),
            ('MASTER_CRAFTSMAN', 'technician'),
            ('OPERATOR', 'technician'),
        ]
        
        cursor.executemany('''
        INSERT OR IGNORE INTO hierarchy_role_mapping (level_code, system_role)
        VALUES (?, ?)
        ''', role_mappings)
        
        conn.commit()
        
        print(f"✅ {len(hierarchy_levels)} سطح سازمانی اضافه شدند")
        print(f"✅ نقشه‌برداری نقش‌ها ایجاد شد")
        
        # نمایش سلسله مراتب
        print("\n📊 سلسله مراتب ایجاد شده:")
        cursor.execute('''
        WITH RECURSIVE org_tree AS (
            SELECT level_code, level_name, parent_level_code, level_order, 0 as depth
            FROM company_hierarchy 
            WHERE parent_level_code IS NULL
            
            UNION ALL
            
            SELECT ch.level_code, ch.level_name, ch.parent_level_code, ch.level_order, ot.depth + 1
            FROM company_hierarchy ch
            INNER JOIN org_tree ot ON ch.parent_level_code = ot.level_code
        )
        SELECT level_name, depth, level_order FROM org_tree ORDER BY level_order, depth
        ''')
        
        for row in cursor.fetchall():
            indent = "  " * row[1]
            print(f"{indent}• {row[0]} (سطح {row[2]})")
        
    except sqlite3.Error as e:
        print(f"❌ خطای SQLite: {e}")
        conn.rollback()
    except Exception as e:
        print(f"❌ خطا: {e}")
        conn.rollback()
    finally:
        conn.close()

if __name__ == "__main__":
    add_hierarchy_table()