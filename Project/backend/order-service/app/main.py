import os
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import select
from .database import SessionLocal, engine
from .models import Base, CartItem, Order, OrderItem
from .security import require_auth, require_role
from .payments import pay
import httpx
from .rate_limit import limiter

PRODUCT_SERVICE_URL = os.getenv("PRODUCT_SERVICE_URL","http://localhost:5001")
INTERNAL_API_KEY = os.getenv("INTERNAL_API_KEY","internal-key")

app = FastAPI(title="order-service")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200", "http://localhost:80", "http://localhost"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try: yield db
    finally: db.close()

@app.get("/health")
def health(): return "OK"

@app.post("/orders/cart", dependencies=[Depends(limiter(30,60))])
def add_to_cart(body: dict, auth=Depends(require_auth), db: Session = Depends(get_db)):
    pid = body.get("productId"); qty = int(body.get("qty", 1))
    if not pid or qty < 1: raise HTTPException(400, "productId & qty required")
    item = CartItem(user_id=auth["user_id"], product_id=int(pid), qty=qty)
    db.add(item); db.commit(); db.refresh(item)
    return {"id": item.id}

@app.get("/orders/cart")
def get_cart(auth=Depends(require_auth), db: Session = Depends(get_db)):
    items = db.execute(select(CartItem).where(CartItem.user_id==auth["user_id"]).order_by(CartItem.id.desc())).scalars().all()
    return {"items":[{"id":i.id,"productId":i.product_id,"qty":i.qty} for i in items]}

@app.post("/orders/checkout", dependencies=[Depends(limiter(10,60))])
def checkout(auth=Depends(require_auth), db: Session = Depends(get_db)):
    items = db.execute(select(CartItem).where(CartItem.user_id==auth["user_id"])).scalars().all()
    if not items: raise HTTPException(400, "Cart empty")

    payload = {"items":[{"productId": i.product_id, "qty": i.qty} for i in items]}
    headers = {"x-internal-key": INTERNAL_API_KEY}
    with httpx.Client() as client:
        v = client.post(f"{PRODUCT_SERVICE_URL}/products/inventory/validate", json=payload, headers=headers, timeout=10.0)
        v.raise_for_status()
        data = v.json()
        if not data.get("ok"):
            return data

    price_map = {str(r["productId"]): r.get("price", 0) for r in data["result"] if r.get("ok")}
    total = sum(price_map.get(str(i.product_id), 0) * i.qty for i in items)

    p = pay(total, auth["user_id"])
    if not p.get("success"): raise HTTPException(402, "Payment failed")
    payment_id = p["payment_id"]

    with httpx.Client() as client:
        d = client.post(f"{PRODUCT_SERVICE_URL}/products/inventory/decrement", json=payload, headers=headers, timeout=10.0)
        d.raise_for_status()

    order = Order(user_id=auth["user_id"], total_amount=total, status="PAID", payment_id=payment_id)
    db.add(order); db.commit(); db.refresh(order)

    for i in items:
        price = price_map.get(str(i.product_id), 0)
        db.add(OrderItem(order_id=order.id, product_id=i.product_id, qty=i.qty, price_at_purchase=price))
    db.commit()

    db.query(CartItem).filter(CartItem.user_id==auth["user_id"]).delete()
    db.commit()

    return {"orderId": order.id, "paymentId": payment_id, "total": total}

@app.get("/orders/history")
def history(auth=Depends(require_auth), db: Session = Depends(get_db)):
    orders = db.execute(select(Order).where(Order.user_id==auth["user_id"]).order_by(Order.id.desc())).scalars().all()
    out = []
    for o in orders:
        items = db.execute(select(OrderItem).where(OrderItem.order_id==o.id)).scalars().all()
        out.append({
            "id": o.id,
            "totalAmount": o.total_amount,
            "status": o.status,
            "paymentId": o.payment_id,
            "items": [{"productId": it.product_id, "qty": it.qty, "priceAtPurchase": it.price_at_purchase} for it in items]
        })
    return {"orders": out}

@app.put("/orders/{order_id}/status")
def update_status(order_id: int, body: dict, auth=Depends(require_role("admin")), db: Session = Depends(get_db)):
    status = body.get("status")
    if status not in ["PLACED","PAID","SHIPPED","DELIVERED","CANCELLED"]:
        raise HTTPException(400, "Invalid status")
    o = db.get(Order, order_id)
    if not o: raise HTTPException(404, "Not found")
    o.status = status; db.commit(); db.refresh(o)
    return {"id": o.id, "status": o.status}

# ---------------- Admin: view all orders ----------------
@app.get("/orders/all", dependencies=[Depends(require_role("admin"))])
def all_orders(auth=Depends(require_role("admin")), db: Session = Depends(get_db)):
    orders = db.execute(select(Order).order_by(Order.id.desc())).scalars().all()
    out = []
    for o in orders:
        items = db.execute(select(OrderItem).where(OrderItem.order_id==o.id)).scalars().all()
        out.append({
            "id": o.id,
            "userId": o.user_id,
            "totalAmount": o.total_amount,
            "status": o.status,
            "paymentId": o.payment_id,
            "items": [{"productId": it.product_id, "qty": it.qty, "priceAtPurchase": it.price_at_purchase} for it in items]
        })
    return {"orders": out}

# ---------------- Admin: update any order status ----------------
@app.put("/orders/update/{order_id}", dependencies=[Depends(require_role("admin"))])
def admin_update_order(order_id: int, body: dict, auth=Depends(require_role("admin")), db: Session = Depends(get_db)):
    status = body.get("status")
    if status not in ["PLACED","PAID","SHIPPED","DELIVERED","CANCELLED"]:
        raise HTTPException(400, "Invalid status")
    o = db.get(Order, order_id)
    if not o:
        raise HTTPException(404, "Not found")
    o.status = status
    db.commit()
    db.refresh(o)
    return {"id": o.id, "status": o.status}

