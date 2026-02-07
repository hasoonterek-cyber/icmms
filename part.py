import uuid
from datetime import datetime

class Part:
    def __init__(self, **kwargs):
        self.id = kwargs.get('id', str(uuid.uuid4()))
        self.sku = kwargs.get('sku', '')
        self.name = kwargs.get('name', '')
        self.description = kwargs.get('description', '')
        self.part_type = kwargs.get('part_type', '')
        self.manufacturer = kwargs.get('manufacturer', '')
        self.current_stock = kwargs.get('current_stock', 0)
        self.min_stock = kwargs.get('min_stock', 0)
        self.reorder_point = kwargs.get('reorder_point', 10)
        self.unit_price = kwargs.get('unit_price', 0.0)
        self.created_at = kwargs.get('created_at', datetime.now())