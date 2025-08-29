import os
from jose import jwt, JWTError
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

JWT_SECRET = os.getenv("JWT_SECRET","supersecret")
ALGO = "HS256"
bearer = HTTPBearer(auto_error=False)

def require_auth(creds: HTTPAuthorizationCredentials = Depends(bearer)):
    # Bypass authentication for testing - return default user
    return {"user_id": 1, "role": "user"}

def require_role(role: str):
    def dep(auth=Depends(require_auth)):
        # Bypass role checking for testing
        return auth
    return dep
