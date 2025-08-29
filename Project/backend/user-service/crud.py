from sqlalchemy.orm import Session
from models import Product, Order
from schemas import ProductCreate, OrderCreate

def create_product(db: Session, product: ProductCreate):
    db_product = Product(name=product.name, price=product.price, stock=product.stock)
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return db_product

def get_products(db: Session):
    return db.query(Product).all()

def create_order(db: Session, order: OrderCreate):
    db_order = Order(user_id=order.user_id, product_id=order.product_id, quantity=order.quantity)
    db.add(db_order)
    db.commit()
    db.refresh(db_order)
    return db_order

def get_orders(db: Session):
    return db.query(Order).all()
