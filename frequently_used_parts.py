# app/api/endpoints/frequently_used_parts.py
from fastapi import APIRouter, Query
from typing import Optional
from ...core.database import get_connection

router = APIRouter()

@router.get("/frequently-used-parts/stats")
async def get_frequently_used_parts_stats(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None
):
    """آمار قطعات پرمصرف"""
    with get_connection() as conn:
        cursor = conn.cursor()
        
        query = '''
        SELECT 
            change_type,
            COUNT(DISTINCT part_name) as unique_parts_count,
            SUM(change_count) as total_changes,
            AVG(change_count) as avg_changes_per_part,
            MAX(change_count) as max_changes
        FROM frequently_used_parts
        WHERE 1=1
        '''
        params = []
        
        if start_date:
            query += " AND DATE(last_change_date) >= ?"
            params.append(start_date)
        
        if end_date:
            query += " AND DATE(last_change_date) <= ?"
            params.append(end_date)
        
        query += " GROUP BY change_type"
        
        cursor.execute(query, params)
        stats = cursor.fetchall()
        
        cursor.execute('''
        SELECT part_name, equipment_name, change_type, change_count, last_change_date
        FROM frequently_used_parts
        ORDER BY change_count DESC
        LIMIT 10
        ''')
        top_parts = cursor.fetchall()
    
    return {
        "statistics": [dict(stat) for stat in stats],
        "top_parts": [dict(part) for part in top_parts]
    }