from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from database import Base, engine, SessionLocal
import models, schemas, auth

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI()

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200", "http://localhost:80", "http://localhost"],  # Angular dev server and nginx
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@app.get("/")
def root():
    return {"message": "User Service API", "version": "1.0.0", "docs": "/docs"}

@app.post("/register/")
def register(user: schemas.UserCreate, db: Session = Depends(get_db)):
    return auth.register_user(db, user)

@app.post("/login/")
def login(user: schemas.UserLogin, db: Session = Depends(get_db)):
    return auth.login_user(db, user)

@app.post("/admin-login/")
def admin_login(user: schemas.UserLogin, db: Session = Depends(get_db)):
    return auth.admin_login_user(db, user)

@app.get("/me/")
def get_current_user(token: str, db: Session = Depends(get_db)):
    return auth.get_current_user(db, token)

@app.get("/verify-token/")
def verify_token(token: str, db: Session = Depends(get_db)):
    return auth.verify_token(db, token)

@app.post("/logout/")
def logout():
    return {"message": "Logged out successfully"}



@app.get("/admin/users/")
def get_all_users(token: str, db: Session = Depends(get_db)):
    """Get all users (admin only)"""
    user = auth.verify_token(db, token)
    
    # Check if user is admin
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    users = db.query(models.User).all()
    return {"users": users}



@app.post("/create-admin/")
def create_admin(user: schemas.UserCreate, db: Session = Depends(get_db)):
    """Create an admin user directly (for testing purposes)"""
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    new_user = models.User(
        name=user.name,
        email=user.email,
        password=user.password,
        role="admin"  # Directly set as admin
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    # Create access token
    access_token = auth.create_access_token(data={"sub": new_user.email, "role": new_user.role})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": new_user.role,
        "user_id": new_user.id
    }


