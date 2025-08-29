# This service should run on port 8003 to avoid conflicts
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Dict, Any
from fastapi import HTTPException

app = FastAPI(title="product-service")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200", "http://localhost:80", "http://localhost"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Sample data
sample_products = [
    {
        "id": 1,
        "name": "iPhone 15 Pro",
        "description": "Latest iPhone with advanced features",
        "price": 149999,
        "stock": 25,
        "category": "Electronics",
        "brand": "Apple",
        "image": "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=300&h=300&fit=crop"
    },
    {
        "id": 2,
        "name": "MacBook Air M2",
        "description": "Ultra-thin laptop with M2 chip",
        "price": 114999,
        "stock": 15,
        "category": "Electronics",
        "brand": "Apple",
        "image": "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=300&h=300&fit=crop"
    }
]

@app.get("/")
def root():
    return {"message": "Product Service API", "version": "1.0.0", "docs": "/docs"}

@app.get("/health")
def health(): 
    return {"status": "ok", "service": "product-service"}

@app.get("/products")
def list_products():
    return {"items": sample_products, "total": len(sample_products)}

@app.get("/products/{product_id}")
def get_product(product_id: int):
    product = next((p for p in sample_products if p["id"] == product_id), None)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@app.post("/admin/products/")
def create_product(product: Dict[str, Any]):
    new_product = {
        "id": len(sample_products) + 1,
        **product
    }
    sample_products.append(new_product)
    return new_product

@app.patch("/products/{product_id}")
def update_product(product_id: int, product: Dict[str, Any]):
    product_index = next((i for i, p in enumerate(sample_products) if p["id"] == product_id), None)
    if product_index is None:
        raise HTTPException(status_code=404, detail="Product not found")
    
    sample_products[product_index].update(product)
    return sample_products[product_index]

@app.delete("/products/{product_id}")
def delete_product(product_id: int):
    product_index = next((i for i, p in enumerate(sample_products) if p["id"] == product_id), None)
    if product_index is None:
        raise HTTPException(status_code=404, detail="Product not found")
    
    deleted_product = sample_products.pop(product_index)
    return {"message": "Product deleted successfully", "product": deleted_product}

