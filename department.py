import uuid
from datetime import datetime

class Department:
    def __init__(self, **kwargs):
        self.id = kwargs.get('id', str(uuid.uuid4()))
        self.site_id = kwargs.get('site_id', '')
        self.name = kwargs.get('name', '')
        self.code = kwargs.get('code', '')
        self.created_at = kwargs.get('created_at', datetime.now())