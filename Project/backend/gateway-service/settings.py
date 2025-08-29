from pydantic import BaseModel

import os

class ServiceConfig(BaseModel):
    user_service: str = os.getenv("USER_SERVICE_URL", "http://user-service:8001")
    product_service: str = os.getenv("PRODUCT_SERVICE_URL", "http://product-service:8002")
    order_service: str = os.getenv("ORDER_SERVICE_URL", "http://order-service:8003")

settings = ServiceConfig()
