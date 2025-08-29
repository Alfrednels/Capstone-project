from fastapi import HTTPException, Header, Depends
import jwt
from typing import Optional

# JWT secret key (should match the one used in user service)
SECRET_KEY = "your-secret-key-here"
ALGORITHM = "HS256"

def verify_jwt_token(token: str) -> dict:
    """Verify JWT token and return payload"""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

def get_user_role_from_token(token: str) -> str:
    """Get user role from JWT token directly"""
    try:
        payload = verify_jwt_token(token)
        return payload.get("role", "user")
    except Exception:
        return "user"

def require_role(role: str):
    async def check_role(authorization: Optional[str] = Header(None)):
        if not authorization:
            raise HTTPException(status_code=401, detail="Unauthorized")
        
        # Extract token from Authorization header
        if not authorization.startswith("Bearer "):
            raise HTTPException(status_code=401, detail="Invalid authorization header")
        
        token = authorization.replace("Bearer ", "")
        
        try:
            # Get user role directly from token
            user_role = get_user_role_from_token(token)
            
            # Check if user has required role
            if user_role != role and user_role != "admin":
                raise HTTPException(status_code=403, detail="Insufficient permissions")
            
            return {"user_id": 1, "role": user_role}
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=401, detail=f"Authentication failed: {str(e)}")
    
    return check_role

def require_internal(x_internal_key: str | None = Header(None)):
    if not x_internal_key or x_internal_key != "internal-key":
        raise HTTPException(status_code=401, detail="Unauthorized")
    return True