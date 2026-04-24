from fastapi import APIRouter, HTTPException, Header
from typing import Optional

from .models import UserCreate, UserLogin, Token, UserOut
from .core import register_user, authenticate_user, create_access_token, decode_token

router = APIRouter()


@router.post("/register", response_model=UserOut)
def register(payload: UserCreate):
    success = register_user(payload.username, payload.password)
    if not success:
        raise HTTPException(status_code=400, detail="Username already exists")
    return UserOut(username=payload.username)


@router.post("/login", response_model=Token)
def login(payload: UserLogin):
    if not authenticate_user(payload.username, payload.password):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    token = create_access_token(data={"sub": payload.username})
    return Token(access_token=token)


@router.get("/me", response_model=UserOut)
def me(authorization: Optional[str] = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = authorization.split(" ", 1)[1]
    username = decode_token(token)
    if not username:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return UserOut(username=username)

