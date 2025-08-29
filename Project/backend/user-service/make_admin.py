from database import SessionLocal
from models import User

def make_admin(email: str):
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == email).first()
        if user:
            user.role = "admin"
            db.commit()
            print(f"User {email} is now an admin!")
        else:
            print(f"User {email} not found!")
    finally:
        db.close()

if __name__ == "__main__":
    make_admin("admin@example.com")
