import uuid
from datetime import datetime

class Unit:
    def __init__(self, **kwargs):
        self.id = kwargs.get('id', str(uuid.uuid4()))
        self.department_id = kwargs.get('department_id', '')
        self.name = kwargs.get('name', '')
        self.code = kwargs.get('code', '')
        self.unit_type = kwargs.get('unit_type', 'maintenance')
        self.created_at = kwargs.get('created_at', datetime.now())