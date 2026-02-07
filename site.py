import uuid
from datetime import datetime

class Site:
    def __init__(self, **kwargs):
        self.id = kwargs.get('id', str(uuid.uuid4()))
        self.name = kwargs.get('name', '')
        self.code = kwargs.get('code', '')
        self.location = kwargs.get('location', {})
        self.is_active = kwargs.get('is_active', True)
        self.created_at = kwargs.get('created_at', datetime.now())